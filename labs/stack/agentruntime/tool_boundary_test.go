package agentruntime

import (
	"context"
	"errors"
	"slices"
	"testing"
)

// 用函数替换一个工具，在原来的执行器上观察调用次数、错误以及模型拿到的引用。
func TestToolBoundary(t *testing.T) {
	const question = "Redis 下线后怎样查库存？"
	for _, tc := range []struct {
		name     string
		allow    bool
		toolErr  error
		wantKind string
		wantCode string
		calls    int
	}{
		{"returned_evidence", true, nil, "tool_completed", "", 1},
		{"tool_error", true, errors.New("手册暂时不可用"), "run_failed", "tool_execution_failed", 1},
		{"denied_before_call", false, nil, "tool_denied", "tool_not_allowed", 0},
	} {
		t.Run(tc.name, func(t *testing.T) {
			engine := DefaultEngine()
			if !tc.allow {
				engine.Release.AllowedTools = nil
			}
			calls := 0
			// 闭包记住外层的 calls。替身返回专用引用，便于确认回答用了这次调用的结果。
			engine.Tools["retrieve_runbook"] = func(_ context.Context, query string) ([]Evidence, error) {
				calls++
				if query != question {
					t.Fatalf("tool query = %q, want %q", query, question)
				}
				if tc.toolErr != nil {
					return nil, tc.toolErr
				}
				return []Evidence{{ID: "lab-stock", Text: "用请求 ID 查商品读取日志。"}}, nil
			}
			ctx := context.Background()
			request := engine.Advance(ctx, question, 0, Checkpoint{})
			if request.Kind != "tool_requested" || request.State.Pending == nil || calls != 0 {
				t.Fatalf("first step = %s, pending = %v, calls = %d", request.Kind, request.State.Pending, calls)
			}
			result := engine.Advance(ctx, question, 1, request.State)
			t.Logf("%s -> %s, calls=%d", request.Kind, result.Kind, calls)
			if result.Kind != tc.wantKind || result.State.Error != tc.wantCode || calls != tc.calls {
				t.Fatalf("tool step = %+v, calls = %d", result, calls)
			}
			if tc.wantCode != "" {
				if result.Status != Failed || len(result.State.Observations) != 0 {
					t.Fatalf("unexpected failure state: %+v", result)
				}
				return
			}
			// 下一次模型决策只拿上一步的检查点；回答中的引用应来自刚才的工具替身。
			final := engine.Advance(ctx, question, 2, result.State)
			if final.Status != Succeeded || final.State.Answer == nil ||
				!slices.Equal(final.State.Answer.Citations, []string{"lab-stock"}) || calls != 1 {
				t.Fatalf("unexpected answer: %+v, calls = %d", final, calls)
			}
		})
	}
}
