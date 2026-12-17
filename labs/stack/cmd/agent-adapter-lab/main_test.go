package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"reflect"
	"slices"
	"strings"
	"testing"

	"study-go-stack/agentruntime"
)

// Day 14：同一组断言同时观察 HTTP、工具调用和答复，防止只看状态码就误判。
func TestShopAdapter(t *testing.T) {
	for _, tc := range []struct {
		scenario   string
		statusCode int
		wantError  string
		citations  []string
	}{
		{"ok", 200, "", []string{"cache-fallback"}},
		{"empty", 200, "", []string{}},
		{"busy", 503, "model_execution_failed", nil},
		{"conflict", 200, "invalid_model_decision", nil},
	} {
		t.Run(tc.scenario, func(t *testing.T) {
			result := runLab(tc.scenario)
			run := result.Run
			if len(result.Exchanges) == 0 || result.Exchanges[0].Status != tc.statusCode || run.Error != tc.wantError {
				t.Fatalf("响应或错误码与预期不符：%+v", result)
			}
			if tc.wantError != "" {
				if len(result.Exchanges) != 1 || run.Status != agentruntime.Failed || run.Answer != nil ||
					len(run.Events) != 1 || run.Events[0].Kind != "run_failed" {
					t.Fatalf("首次决策失败后应直接结束：%+v", result)
				}
				return
			}
			if len(result.Exchanges) != 2 || run.Status != agentruntime.Succeeded || run.Answer == nil {
				t.Fatalf("应经两轮模型请求后回答：%+v", result)
			}
			first, second := result.Exchanges[0], result.Exchanges[1]
			if len(first.Request.Results) != 0 || first.Reply.Call == nil || second.Status != 200 ||
				len(second.Request.Results) != 1 || second.Request.Results[0].Tool != first.Reply.Call.Name {
				t.Fatalf("第二轮必须带回第一轮请求的工具结果：%+v", result.Exchanges)
			}
			// 未命中时仍有一次查找记录，其中的证据列表为空。
			var ids []string
			for _, item := range second.Request.Results[0].Evidence {
				ids = append(ids, item.ID)
			}
			if !slices.Equal(ids, tc.citations) || !slices.Equal(run.Answer.Citations, tc.citations) {
				t.Fatalf("回填与引用应为 %v，得到 %v 和 %v", tc.citations, ids, run.Answer.Citations)
			}
		})
	}
}

// 解析失败的回复也必须留下一轮记录，而且不能让第一段工具请求进入执行器。
func TestRejectedReply(t *testing.T) {
	for scenario, reason := range map[string]string{"extra": "extra_content", "typo": "invalid_reply"} {
		t.Run(scenario, func(t *testing.T) {
			report := runLab(scenario)
			if len(report.Exchanges) != 1 {
				t.Fatalf("应保留失败的这一轮 HTTP 请求，实际有 %d 轮", len(report.Exchanges))
			}
			round := report.Exchanges[0]
			if round.Status != 200 || round.Reply != nil || round.DecodeError != reason {
				t.Fatalf("应拒绝整份回复并记录 %s，实际为 %+v", reason, round)
			}
			run := report.Run
			if run.Error != "model_execution_failed" || run.Answer != nil || len(run.Events) != 1 || run.Events[0].Kind != "run_failed" {
				t.Fatalf("预期直接失败，不应产生工具请求或最终回答，实际为 %+v", run)
			}
		})
	}
}

func TestDecodeReply(t *testing.T) {
	const valid = `{"call":{"name":"retrieve_runbook","query":"Redis"}}`
	for _, tc := range []struct{ body, reason string }{
		{valid + " \n\t", ""},
		{valid + "{}", "extra_content"},
		{valid + "?", "extra_content"},
		{"", "invalid_reply"},
		{"null", "invalid_reply"},
		{`{"call":`, "invalid_reply"},
		{`{"call":{"query":32}}`, "invalid_reply"},
		{`{"unexpected":true}`, "invalid_reply"},
	} {
		reply, reason := decodeReply(strings.NewReader(tc.body))
		if reason != tc.reason || (reply == nil) != (tc.reason != "") {
			t.Errorf("输入 %q 预期错误 %q，实际错误 %q，回复 %+v", tc.body, tc.reason, reason, reply)
		}
	}
}

// 网页用固定样例让没有 Go 环境的同学也能练习。比较 JSON 内容，忽略缩进和字段顺序。
func TestAdapterWebSamples(t *testing.T) {
	raw, err := os.ReadFile("../../../../web/src/adapter-samples.json")
	if err != nil {
		t.Fatal(err)
	}
	var samples map[string]any
	if err := json.Unmarshal(raw, &samples); err != nil {
		t.Fatal(err)
	}
	// missing 需要按第 12 天讲义临时改动源码，正常版本不会生成该样例。
	for _, name := range []string{"ok", "empty", "busy", "conflict", "extra", "typo", "late", "stalled"} {
		t.Run(name, func(t *testing.T) {
			raw, err := json.Marshal(runLab(name))
			if err != nil {
				t.Fatal(err)
			}
			var actual any
			if err := json.Unmarshal(raw, &actual); err != nil {
				t.Fatal(err)
			}
			if !reflect.DeepEqual(samples[name], actual) {
				t.Fatalf("网页样例与 Go 实验不一致，核对 go run ./cmd/agent-adapter-lab %s 的输出", name)
			}
		})
	}
}

// 不比较精确耗时。只检查超时时实际收到的字段，避免受机器快慢影响。
func TestTimeoutStage(t *testing.T) {
	for name, wantStatus := range map[string]int{"late": 0, "stalled": 200} {
		t.Run(name, func(t *testing.T) {
			result := runLab(name)
			if len(result.Exchanges) != 1 {
				t.Fatalf("预期保留一次请求，实际为 %d 次", len(result.Exchanges))
			}
			round := result.Exchanges[0]
			if round.Status != wantStatus {
				t.Fatalf("预期状态码 %d，实际 %d（0 表示未收到响应头）。检查模拟服务是否及时 Flush", wantStatus, round.Status)
			}
			if round.TransportError != "timeout" ||
				round.DecodeError != "" || round.Reply != nil {
				t.Fatalf("预期在读完整份回复前超时，实际为 %+v", round)
			}
			run := result.Run
			if run.Error != "model_execution_failed" || len(run.Events) != 1 || run.Events[0].Kind != "run_failed" {
				t.Fatalf("超时后不能推进到工具调用，实际事件为 %+v", run.Events)
			}
		})
	}
}

func TestCanceledRequest(t *testing.T) {
	server := httptest.NewServer(modelServer("ok"))
	defer server.Close()
	model := httpModel{url: server.URL, client: server.Client()}
	ctx, cancel := context.WithCancel(context.Background())
	cancel() // 在发起请求前主动取消，与等待截止时间到达分开验证。
	_, err := model.Next(ctx, "Redis", agentruntime.Checkpoint{})
	if !errors.Is(err, context.Canceled) || len(model.exchanges) != 1 ||
		model.exchanges[0].TransportError != "canceled" || model.exchanges[0].Status != 0 {
		t.Fatalf("预期收到取消信号且没有状态码，实际为 %v %+v", err, model.exchanges)
	}
}

func TestReplySize(t *testing.T) {
	// 用合法空白补齐正文。恰好达到限制时仍能解码，多一个字节就要拒绝整份回复。
	const reply = `{"answer":{"text":"ok"}}`
	for _, size := range []int{maxReply, maxReply + 1} {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			io.WriteString(w, reply+strings.Repeat(" ", size-len(reply)))
		}))
		defer server.Close()
		model := httpModel{url: server.URL, client: server.Client()}
		decision, err := model.Next(context.Background(), "Redis", agentruntime.Checkpoint{})
		if size == maxReply && (err != nil || decision.Answer == nil) {
			t.Fatalf("恰好 %d 字节应成功，实际为 %v", size, err)
		}
		if size > maxReply && (err == nil || decision.Answer != nil || model.exchanges[0].DecodeError != "reply_too_large") {
			t.Fatalf("超出上限不能返回截断的答复，实际为 %+v", model.exchanges)
		}
	}
}
