// 这堂课用同一份手册检查四种答复。运行逻辑和四项评估都来自现有订单 Agent。
package main

import (
	"context"
	"fmt"

	"study-go-stack/agentruntime"
)

const question = "Redis 下线后商品查询怎么办？"

// 保留正常模型的工具决策，只对指定题目的最终答案做一次受控修改。
type editedModel struct {
	base agentruntime.Model
	edit func(*agentruntime.Answer)
}

func (m editedModel) Next(ctx context.Context, input string, state agentruntime.Checkpoint) (agentruntime.Decision, error) {
	decision, err := m.base.Next(ctx, input, state)
	if err == nil && input == question && decision.Answer != nil {
		m.edit(decision.Answer)
	}
	return decision, err
}

func main() {
	ctx := context.Background()
	for _, sample := range []struct {
		name string
		edit func(*agentruntime.Answer)
	}{
		{name: "原始答复"},
		{name: "只换引用", edit: func(a *agentruntime.Answer) {
			a.Citations = []string{"missing-runbook"}
		}},
		{name: "只换结论", edit: func(a *agentruntime.Answer) {
			a.Text = "[cache-fallback] 即使 PostgreSQL 可用，Redis 下线后商品查询也一定失败。"
		}},
		// 这句保留了回源条件，却额外保证了手册没有测量过的耗时。
		{name: "只加耗时承诺", edit: func(a *agentruntime.Answer) {
			a.Text = "[cache-fallback] PostgreSQL 可用时，回源查询一定在 100 毫秒内完成。"
		}},
	} {
		engine := agentruntime.DefaultEngine()
		if sample.edit != nil {
			engine.Model = editedModel{base: engine.Model, edit: sample.edit}
		}
		run := agentruntime.Trace(ctx, engine, question)
		fmt.Printf("\n[%s]\n", sample.name)
		for _, event := range run.Events {
			// 事件携带多种数据。类型断言取出工具已返回的原文，方便逐句核对。
			if result, ok := event.Data.(agentruntime.Observation); ok {
				for _, item := range result.Evidence {
					fmt.Printf("证据 [%s] %s\n", item.ID, item.Text)
				}
			}
		}
		if run.Answer != nil {
			fmt.Printf("答复 %s\n引用 %v\n", run.Answer.Text, run.Answer.Citations)
		} else {
			fmt.Printf("终止原因 %s\n", run.Error)
		}
		// 四项检查会在同一个模型配置上重新执行，包括 Redis 问题。
		report := agentruntime.Evaluate(ctx, engine)
		fmt.Printf("执行状态 %s | %s passed=%t\n", run.Status, report.Dataset, report.Passed)
	}
}
