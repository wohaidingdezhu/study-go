package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"study-go/order"
)

// 和学习页共用四条期望记录。测试从 HTTP 入口进入，再按网页接收的顺序读事件。
func TestShop(t *testing.T) {
	data, err := os.ReadFile("../../../contracts/ai-shop.json")
	if err != nil {
		t.Fatal(err)
	}
	var cases []struct{ Question, Tool, Source, Empty, Answer string }
	if json.Unmarshal(data, &cases) != nil || len(cases) != 4 {
		t.Fatal("请检查学习页样例")
	}
	app := assistant{store: order.NewMemoryStore()}.routes()
	for _, tc := range cases {
		t.Run(tc.Question, func(t *testing.T) {
			input, _ := json.Marshal(map[string]string{"question": tc.Question})
			req := httptest.NewRequest("POST", "/ask", strings.NewReader(string(input)))
			req.Header.Set("Content-Type", "application/json")
			res := httptest.NewRecorder()
			app.ServeHTTP(res, req)
			if !res.Flushed || !strings.HasPrefix(res.Header().Get("Content-Type"), "text/event-stream") {
				t.Fatal("缺少流式响应")
			}
			events := map[string]string{}
			var sequence []string
			for _, line := range strings.Split(strings.TrimSuffix(res.Body.String(), "\n\n"), "\n\n") {
				var event struct{ Kind, Text string }
				if err := json.Unmarshal([]byte(strings.TrimPrefix(line, "data: ")), &event); err != nil {
					t.Fatal(err)
				}
				events[event.Kind] += event.Text
				sequence = append(sequence, event.Kind)
			}
			want := "mode tool source delta delta done"
			if tc.Empty != "" {
				want = "mode tool empty delta done"
			}
			if strings.Join(sequence, " ") != want || events["tool"] != tc.Tool || events["source"] != tc.Source || events["empty"] != tc.Empty || events["delta"] != tc.Answer {
				t.Fatalf("收到 %v，内容 %v", sequence, events)
			}
			t.Log(tc.Tool, events["delta"])
		})
	}
}

// 用临时 HTTP 服务代替模型，检查两次请求之间是否真的加入工具结果。
func TestChat(t *testing.T) {
	for _, interrupted := range []bool{false, true} {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			var in struct {
				Model    string
				Messages []message
				Stream   bool
				Tools    []any
			}
			if json.NewDecoder(r.Body).Decode(&in) != nil || in.Model != "test" || r.URL.Path != "/api/chat" {
				t.Error("请求格式错误")
				return
			}
			if !in.Stream {
				if len(in.Tools) != 2 || len(in.Messages) != 2 {
					t.Error("第一轮缺少问题或工具")
				}
				fmt.Fprintln(w, `{"done":true,"message":{"role":"assistant","tool_calls":[{"function":{"name":"stock","arguments":{"id":1}}}]}}`)
				return
			}
			if len(in.Messages) != 4 || len(in.Tools) != 0 || len(in.Messages[2].ToolCalls) != 1 || in.Messages[3].ToolName != "stock" || in.Messages[3].Content != "Notebook 库存 5 本。" {
				t.Error("第二轮没有保留查询记录")
			}
			fmt.Fprintln(w, `{"message":{"content":"还剩"}}`)
			if !interrupted {
				fmt.Fprintln(w, `{"message":{"content":"5 本"},"done":true}`)
			}
		}))
		a := assistant{store: order.NewMemoryStore(), model: "test", endpoint: server.URL}
		answer := ""
		err := a.run(context.Background(), "库存 1", func(kind, text string) error {
			if kind == "delta" {
				answer += text
			}
			return nil
		})
		server.Close()
		if interrupted && (err == nil || answer != "还剩") || !interrupted && (err != nil || answer != "还剩5 本") {
			t.Fatalf("中断=%v，回答=%q，错误=%v", interrupted, answer, err)
		}
	}
}

func TestRetrieval(t *testing.T) {
	// 第一个向量是问题。故意让它和第二段（配送）最接近，检测下标偏移。
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var in struct{ Input []string }
		if r.URL.Path != "/api/embed" || json.NewDecoder(r.Body).Decode(&in) != nil || len(in.Input) != 4 || in.Input[0] != "什么时候寄出" {
			t.Error("向量请求格式错误")
		}
		fmt.Fprintln(w, `{"embeddings":[[1,0],[0,1],[1,0],[-1,0]]}`)
	}))
	defer server.Close()
	a := assistant{embed: "test", endpoint: server.URL}
	source, doc, err := a.retrieve(context.Background(), "什么时候寄出")
	if err != nil || !strings.Contains(source, "配送") || !strings.Contains(doc, "2 个工作日") {
		t.Fatal(source, doc, err)
	}
	if best, err := nearest([][]float64{{1, 0}, {0, 1}}); err != nil || best != -1 {
		t.Fatal("低分应保留空结果")
	}
	if _, err := nearest([][]float64{{1, 0}, {1}}); err == nil {
		t.Fatal("维度错误应终止")
	}
}

func TestToolBoundary(t *testing.T) {
	a := assistant{store: order.NewMemoryStore()}
	for _, name := range []string{"delete", "stock"} {
		if _, _, err := a.execute(context.Background(), function{Name: name}, ""); err == nil {
			t.Fatalf("不应执行 %s 或无效商品号", name)
		}
	}
	// 在同一份内存里下单后重查。证明工具读到的是业务数据，而非写在提示词里的 5。
	ctx := context.Background()
	if _, _, err := a.store.Create(ctx, "test", order.Request{ProductID: 1, Quantity: 2}); err != nil {
		t.Fatal(err)
	}
	_, text, err := a.execute(ctx, example("库存 1").ToolCalls[0].Function, "")
	if err != nil || !strings.Contains(text, "3 本") {
		t.Fatal(text, err)
	}
}
