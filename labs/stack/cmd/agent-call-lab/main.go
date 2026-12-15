// 第 16 天：两次查询使用同一个工具，靠调用编号把每份结果交回原来的问题。
package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"strings"

	"study-go-stack/agentruntime"
)

type call struct {
	ID    string `json:"call_id"`
	Query string `json:"query"`
}

type result struct {
	ID string `json:"call_id"`
	// 这里仅展示证据编号。空列表表示查过，没找到匹配的手册。
	Evidence []string `json:"evidence"`
}

// 本实验约定每次调用恰好返回一次，整批校验通过才能交给下一轮。
// 先记录每个编号在请求中的位置，再按编号放回结果，耗时随条数线性增长。
func pair(calls []call, arrivals []result) ([]result, error) {
	positions := make(map[string]int, len(calls))
	for i, request := range calls {
		if strings.TrimSpace(request.ID) == "" {
			return nil, fmt.Errorf("调用编号为空")
		}
		if _, exists := positions[request.ID]; exists {
			return nil, fmt.Errorf("调用编号重复 %s", request.ID)
		}
		positions[request.ID] = i
	}

	ordered := make([]result, len(calls))
	for _, reply := range arrivals {
		// Go 查不到键时会返回零值 0，必须用 ok 区分“没找到”和“第一个位置”。
		index, ok := positions[reply.ID]
		if !ok {
			return nil, fmt.Errorf("未知编号 %s", reply.ID)
		}
		if ordered[index].ID != "" {
			return nil, fmt.Errorf("重复结果 %s", reply.ID)
		}
		ordered[index] = reply
	}
	for i, reply := range ordered {
		// 检查编号，不能用证据数量判断结果是否抵达。
		if reply.ID == "" {
			return nil, fmt.Errorf("缺少结果 %s", calls[i].ID)
		}
	}
	return ordered, nil
}

type sample struct {
	Arrivals []result `json:"arrivals"`
	Ordered  []result `json:"ordered,omitempty"`
	Error    string   `json:"error,omitempty"`
}

type lesson struct {
	Calls []call            `json:"calls"`
	Cases map[string]sample `json:"cases"`
}

func examples() (lesson, error) {
	calls := []call{{"A", "Redis 不可用怎么办？"}, {"B", "如何烤面包？"}}
	engine := agentruntime.DefaultEngine()
	var results []result
	for _, request := range calls {
		// 复用已有的工具权限检查与手册查询。调用编号由本实验保存在工具输出外层。
		state := agentruntime.Checkpoint{Pending: &agentruntime.ToolCall{Name: "retrieve_runbook", Query: request.Query}}
		step := engine.Advance(context.Background(), request.Query, 1, state)
		if step.Kind != "tool_completed" {
			return lesson{}, fmt.Errorf("查询 %s 失败 %s", request.ID, step.Kind)
		}
		reply := result{ID: request.ID, Evidence: []string{}}
		for _, item := range step.State.Observations[0].Evidence {
			reply.Evidence = append(reply.Evidence, item.ID)
		}
		results = append(results, reply)
	}

	// 人为控制到达顺序和故障，避免依赖网络快慢。工具只查询了两次。
	a, b := results[0], results[1]
	cases := make(map[string]sample)
	for name, arrivals := range map[string][]result{
		"reverse":   {b, a},
		"duplicate": {b, b},
		"missing":   {a},
		"unknown":   {a, {ID: "C", Evidence: b.Evidence}},
	} {
		ordered, err := pair(calls, arrivals)
		example := sample{Arrivals: arrivals, Ordered: ordered}
		if err != nil {
			example.Error = err.Error()
		}
		cases[name] = example
	}
	return lesson{Calls: calls, Cases: cases}, nil
}

func main() {
	data, err := examples()
	if err != nil {
		log.Fatal(err)
	}
	// 网页也读这一组输出，测试会核对它与本机运行结果是否一致。
	if len(os.Args) == 2 && os.Args[1] == "-json" {
		encoder := json.NewEncoder(os.Stdout)
		encoder.SetIndent("", "  ")
		if err := encoder.Encode(data); err != nil {
			log.Fatal(err)
		}
		return
	}
	for _, request := range data.Calls {
		fmt.Printf("调用 %s · %s\n", request.ID, request.Query)
	}
	for _, name := range []string{"reverse", "duplicate", "missing", "unknown"} {
		example := data.Cases[name]
		fmt.Printf("%s 到达 %v → ", name, example.Arrivals)
		if example.Error != "" {
			fmt.Println("停止回填，" + example.Error)
		} else {
			fmt.Println("按请求顺序回填", example.Ordered)
		}
	}
}
