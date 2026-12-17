// 商店助手的 HTTP 适配器练习。服务只在本机临时运行，退出时自动关闭。
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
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

// 教学回复只允许一份小 JSON。限制的是正文的字节数。
const maxReply = 64 * 1024

type exchange struct {
	Request modelInput `json:"request"`
	// 没收到响应头就没有 HTTP 状态码。省略字段，避免把零值 0 误认成状态码。
	Status         int         `json:"status,omitempty"`
	TransportError string      `json:"transport_error,omitempty"`
	Reply          *modelReply `json:"reply,omitempty"`
	// 保留失败发生在哪一层，不把无法解析的原始内容写进运行记录。
	DecodeError string `json:"decode_error,omitempty"`
}

// Day 17：教学协议规定一轮只接受一份回复。Decode 一次只会读取第一个值。
// 模型能否同时要求调用工具和给出答案，由执行器在解析成功后另行判断。
func decodeReply(body io.Reader) (*modelReply, string) {
	decoder := json.NewDecoder(body)
	decoder.DisallowUnknownFields()
	var reply *modelReply
	if err := decoder.Decode(&reply); err != nil || reply == nil {
		return nil, "invalid_reply"
	}
	// 允许结尾换行和空格。只有读到 EOF（输入结束）才说明后面没有多余内容。
	if err := decoder.Decode(new(json.RawMessage)); err != io.EOF {
		return nil, "extra_content"
	}
	return reply, ""
}

// Day 18：按实际读到的阶段记录失败。错误可能被 HTTP 客户端包装，用 errors.Is 检查原因。
func transportError(err error) string {
	var timedOut interface{ Timeout() bool }
	switch {
	case errors.Is(err, context.Canceled):
		return "canceled"
	case errors.Is(err, context.DeadlineExceeded), errors.As(err, &timedOut) && timedOut.Timeout():
		return "timeout"
	default:
		return "io_error"
	}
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
	// 一次 Next 对应一次请求尝试。defer 等到退出函数时再读取 record 的最终值。
	record := exchange{Request: input}
	defer func() { m.exchanges = append(m.exchanges, record) }()
	resp, err := m.client.Do(req)
	if err != nil {
		record.TransportError = transportError(err)
		return agentruntime.Decision{}, err
	}
	defer resp.Body.Close()

	// Day 13：收到 HTTP 响应后还要检查状态码。503 时不能把错误页当作决策解析。
	record.Status = resp.StatusCode
	if resp.StatusCode != http.StatusOK {
		return agentruntime.Decision{}, fmt.Errorf("模型接口返回 %s", resp.Status)
	}
	// 本实验传输单份小 JSON。先确认正文传完，避免把读取超时误报为 JSON 拼错。
	data, err := io.ReadAll(io.LimitReader(resp.Body, maxReply+1))
	if err != nil {
		record.TransportError = transportError(err)
		return agentruntime.Decision{}, err
	}
	// 多读一个字节才能区分恰好达到上限和超出上限，不能把截断的前缀当成完整回复。
	if len(data) > maxReply {
		record.DecodeError = "reply_too_large"
		return agentruntime.Decision{}, fmt.Errorf("模型回复超过 %d 字节", maxReply)
	}
	reply, reason := decodeReply(bytes.NewReader(data))
	record.Reply = reply
	record.DecodeError = reason
	if reason != "" {
		return agentruntime.Decision{}, fmt.Errorf("模型回复解析失败 %s", reason)
	}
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
		switch scenario {
		case "late", "stalled":
			if scenario == "stalled" {
				// 将 200 和半截正文立即发出去，客户端会在读取剩余正文时超时。
				w.Header().Set("Content-Type", "application/json")
				fmt.Fprint(w, `{"call":`)
				w.(http.Flusher).Flush()
			}
			// late 不写任何内容。两种场景都等到客户端断开，再结束处理。
			select {
			case <-r.Context().Done():
			case <-time.After(5 * time.Second):
				// 练习时即使误删客户端超时，临时服务也会退出。
			}
			return
		case "extra":
			// 第一份是可执行的工具请求。即使它单独看起来正确，也要核对整条回复。
			fmt.Fprint(w, `{"call":{"name":"retrieve_runbook","query":"Redis"}} {"answer":{"text":"已完成"}}`)
			return
		case "typo":
			// 把 query 故意拼成 qurey。默认解码器会忽略陌生字段。
			fmt.Fprint(w, `{"call":{"name":"retrieve_runbook","qurey":"Redis"}}`)
			return
		case "busy":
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
	if scenario == "late" || scenario == "stalled" {
		// 每轮请求的时间上限包含等待响应头和读取正文。仅故障样例缩短等待。
		client.Timeout = 500 * time.Millisecond
	}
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
		fmt.Fprintln(os.Stderr, "用法：go run ./cmd/agent-adapter-lab ok|empty|busy|conflict|extra|typo|late|stalled")
		os.Exit(2)
	}
	scenario := os.Args[1]
	switch scenario {
	case "ok", "empty", "busy", "conflict", "extra", "typo", "late", "stalled":
		result := runLab(scenario)
		encoder := json.NewEncoder(os.Stdout)
		encoder.SetIndent("", "  ")
		if err := encoder.Encode(result); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
	default:
		fmt.Fprintln(os.Stderr, "请选择 ok、empty、busy、conflict、extra、typo、late 或 stalled")
		os.Exit(2)
	}
}
