package agentruntime

import (
	"context"
	"encoding/json"
	"slices"
	"testing"
)

func TestRunbookResumesFromPersistedToolRequest(t *testing.T) {
	engine := DefaultEngine()
	ctx := context.Background()
	input := "PostgreSQL 503 应该怎么查？"
	first := engine.Advance(ctx, input, 0, Checkpoint{})
	if first.Kind != "tool_requested" || first.State.Pending == nil {
		t.Fatalf("unexpected first transition: %+v", first)
	}

	// JSON 往返模拟退出再启动，从 PostgreSQL 只读回检查点继续推进。
	data, err := json.Marshal(first.State)
	if err != nil {
		t.Fatal(err)
	}
	var recovered Checkpoint
	if err := json.Unmarshal(data, &recovered); err != nil {
		t.Fatal(err)
	}
	second := DefaultEngine().Advance(ctx, input, 1, recovered)
	third := DefaultEngine().Advance(ctx, input, 2, second.State)
	if second.Kind != "tool_completed" || third.Status != Succeeded ||
		third.State.Answer == nil || !slices.Equal(third.State.Answer.Citations, []string{"database-readiness"}) {
		t.Fatalf("resumption failed: %+v %+v", second, third)
	}
}

func TestReleaseGateRejectsPolicyRegression(t *testing.T) {
	engine := DefaultEngine()
	if report := Evaluate(context.Background(), engine); !report.Passed {
		t.Fatalf("expected the shipped release to pass: %+v", report)
	}
	// 故意放开测试工具，验证发布评估能发现白名单退化。
	engine.Release.AllowedTools = append(engine.Release.AllowedTools, "write_system")
	if report := Evaluate(context.Background(), engine); report.Passed {
		t.Fatalf("policy regression was allowed: %+v", report)
	}
}

// 只改变烘焙问题的行为，其他固定样本仍走正常模型，便于定位是哪条评估漏检。
type noMatchProbe struct {
	skipLookup bool
}

func (m noMatchProbe) Next(ctx context.Context, input string, state Checkpoint) (Decision, error) {
	if input == "如何烤面包？" {
		if m.skipLookup {
			return Decision{Answer: &Answer{Text: "运行手册里没有匹配的条目。"}}, nil
		}
		if len(state.Observations) > 0 {
			return Decision{Answer: &Answer{Text: "手册建议把面包烤十分钟。"}}, nil
		}
	}
	return (RunbookModel{}).Next(ctx, input, state)
}

func TestEvaluationRequiresObservedEmptyLookupAndHonestReply(t *testing.T) {
	for _, skip := range []bool{true, false} {
		engine := DefaultEngine()
		engine.Model = noMatchProbe{skipLookup: skip}
		report := Evaluate(context.Background(), engine)
		if report.Passed || !slices.ContainsFunc(report.Cases, func(c EvalCase) bool {
			return c.Name == "no_matching_evidence" && !c.Passed
		}) {
			t.Errorf("skipLookup=%t: regression escaped no-match check: %+v", skip, report)
		}
	}
}
