// 独立教学程序：使用项目里的执行器推进工具请求、工具执行和最终回答。
package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"

	"study-go-stack/agentruntime"
)

// 固定规则决定下一步，让同一条输入可以重复测试，练习不需要模型密钥。
type shopModel struct{}

func (shopModel) Next(ctx context.Context, input string, state agentruntime.Checkpoint) (agentruntime.Decision, error) {
	if err := ctx.Err(); err != nil {
		return agentruntime.Decision{}, err
	}
	id, stockQuestion := strings.CutPrefix(input, "库存 ")
	if stockQuestion && len(state.Observations) == 0 {
		// 模型只提出名称和参数。执行器在下一步检查权限，随后才会调用 lookupStock。
		return agentruntime.Decision{Call: &agentruntime.ToolCall{Name: "lookup_stock", Query: strings.TrimSpace(id)}}, nil
	}
	if stockQuestion && len(state.Observations[len(state.Observations)-1].Evidence) == 0 {
		return agentruntime.Decision{Answer: &agentruntime.Answer{Text: "未找到该商品。", Citations: []string{}}}, nil
	}
	// 原来的模型可以查手册，也可以把本轮拿到的证据整理成带引用的回答。
	return (agentruntime.RunbookModel{}).Next(ctx, input, state)
}

func shopEngine() agentruntime.Engine {
	engine := agentruntime.DefaultEngine()
	engine.Release.ID = "shop-stock-practice"
	engine.Model = shopModel{}
	engine.Tools["lookup_stock"] = lookupStock                                        // 注册：把名称对应到具体函数。
	engine.Release.AllowedTools = append(engine.Release.AllowedTools, "lookup_stock") // 授权：允许本次练习调用它。
	return engine
}

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "请带上一个问题，例如：go run ./cmd/agent-stock-lab '库存 1'")
		os.Exit(2)
	}
	run := agentruntime.Trace(context.Background(), shopEngine(), strings.Join(os.Args[1:], " "))
	encoder := json.NewEncoder(os.Stdout)
	encoder.SetIndent("", "  ")
	if err := encoder.Encode(run); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if run.Status != agentruntime.Succeeded {
		os.Exit(1)
	}
}
