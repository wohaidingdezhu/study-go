// 商店助手的 HTTP 适配器练习。服务只在本机临时运行，退出时自动关闭。
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"time"

	"study-go-stack/agentruntime"
)

// 教学协议每轮只允许一个调用。真实供应商可能要求完整消息历史和调用 ID。
type modelInput struct {
	Question string                     `json:"question"`
	Results  []agentruntime.Observation `json:"results"`
}

type modelReply struct {
	Call   *agentruntime.ToolCall `json:"call,omitempty"`
	Answer *agentruntime.Answer   `json:"answer,omitempty"`
}

// Day 12：把工具结果放回请求。暂时去掉 Results 这一行，观察重复调用，再恢复它。
func buildInput(question string, state agentruntime.Checkpoint) modelInput {
	return modelInput{
		Question: question,
		Results:  state.Observations,
	}
}

// 适配器实现项目的 Model 接口。执行器依然负责权限、工具执行、步数和引用校验。
type httpModel struct {
	url       string
	client    *http.Client
	exchanges []exchange
}

type exchange struct {
	Request modelInput  `json:"request"`
	Status  int         `json:"status"`
	Reply   *modelReply `json:"reply,omitempty"`
}

func (m *httpModel) Next(ctx context.Context, question string, state agentruntime.Checkpoint) (agentruntime.Decision, error) {
	input := buildInput(question, state)
	body, err := json.Marshal(input)
	if err != nil {
		return agentruntime.Decision{}, err
	}
	// 把执行器的取消信号传到 HTTP 请求，避免调用方超时后继续等待响应。
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, m.url, bytes.NewReader(body))
	if err != nil {
		return agentruntime.Decision{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := m.client.Do(req)
	if err != nil {
		return agentruntime.Decision{}, err
	}
	defer resp.Body.Close()

	// Day 13：收到 HTTP 响应后还要检查状态码。503 时不能把错误页当作决策解析。
	record := exchange{Request: input, Status: resp.StatusCode}
	if resp.StatusCode != http.StatusOK {
		m.exchanges = append(m.exchanges, record)
		return agentruntime.Decision{}, fmt.Errorf("模型接口返回 %s", resp.Status)
	}
	var reply modelReply
	if err := json.NewDecoder(resp.Body).Decode(&reply); err != nil {
		return agentruntime.Decision{}, err
	}
	record.Reply = &reply
	m.exchanges = append(m.exchanges, record)
	return agentruntime.Decision{Call: reply.Call, Answer: reply.Answer}, nil
}

// 用已有的固定规则回答请求。故障开关只改变响应，方便逐个验证错误发生在哪一层。
func modelServer(scenario string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var input modelInput
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
			http.Error(w, "请求格式错误", http.StatusBadRequest)
			return
		}
		if scenario == "busy" {
			http.Error(w, "服务暂不可用", http.StatusServiceUnavailable)
			return
		}
		state := agentruntime.Checkpoint{Observations: input.Results}
		decision, err := (agentruntime.RunbookModel{}).Next(r.Context(), input.Question, state)
		if err != nil {
			http.Error(w, "决策中断", http.StatusInternalServerError)
			return
		}
		if scenario == "conflict" {
			// 故意同时给出调用和回答，观察执行器如何处理相互冲突的指令。
			decision.Answer = &agentruntime.Answer{Text: "已查完手册"}
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(modelReply{Call: decision.Call, Answer: decision.Answer})
	}
}

type report struct {
	Exchanges []exchange             `json:"exchanges"`
	Run       agentruntime.ReplayRun `json:"run"`
}

func runLab(scenario string) report {
	server := httptest.NewServer(modelServer(scenario))
	defer server.Close()
	client := server.Client()
	client.Timeout = 3 * time.Second
	adapter := &httpModel{url: server.URL, client: client}
	engine := agentruntime.DefaultEngine()
	engine.Model = adapter
	engine.Release.ID = "shop-http-practice"
	question := "Redis 下线后商品查询怎么办？"
	if scenario == "empty" {
		question = "如何烤面包？"
	}
	// Trace 负责循环；只有模型决策走 HTTP，查手册仍是本地 Go 函数。
	run := agentruntime.Trace(context.Background(), engine, question)
	return report{Exchanges: adapter.exchanges, Run: run}
}

func main() {
	if len(os.Args) != 2 {
		fmt.Fprintln(os.Stderr, "用法：go run ./cmd/agent-adapter-lab ok|empty|busy|conflict")
		os.Exit(2)
	}
	scenario := os.Args[1]
	switch scenario {
	case "ok", "empty", "busy", "conflict":
		result := runLab(scenario)
		encoder := json.NewEncoder(os.Stdout)
		encoder.SetIndent("", "  ")
		if err := encoder.Encode(result); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
	default:
		fmt.Fprintln(os.Stderr, "请选择 ok、empty、busy 或 conflict")
		os.Exit(2)
	}
}
