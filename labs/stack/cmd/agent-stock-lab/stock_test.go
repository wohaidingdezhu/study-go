//go:build practice

package main

import (
	"context"
	"slices"
	"strings"
	"testing"

	"study-go-stack/agentruntime"
)

// 练习验收走完整工具循环，观察真正交给模型的资料和最终引用。
func TestShopAssistant(t *testing.T) {
	for _, tc := range []struct{ name, input, tool, citation, text string }{
		{"有货", "库存 1", "lookup_stock", "stock-1", "库存 5 本"},
		{"卖光", "库存 2", "lookup_stock", "stock-2", "库存 0 本"},
		{"查无商品", "库存 999", "lookup_stock", "", "未找到该商品"},
		{"原功能", "Redis 下线后商品查询怎么办？", "retrieve_runbook", "cache-fallback", "回源"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			run := agentruntime.Trace(context.Background(), shopEngine(), tc.input)
			if run.Status != agentruntime.Succeeded || run.Answer == nil || len(run.Events) != 3 {
				t.Fatalf("期望三步完成，实际状态 %s，轨迹 %+v", run.Status, run.Events)
			}
			obs, ok := run.Events[1].Data.(agentruntime.Observation)
			if !ok || obs.Tool != tc.tool {
				t.Fatalf("期望工具 %s，实际事件 %+v", tc.tool, run.Events[1])
			}
			var wantIDs, gotIDs []string
			if tc.citation != "" {
				wantIDs = []string{tc.citation}
			}
			for _, item := range obs.Evidence {
				gotIDs = append(gotIDs, item.ID)
			}
			if !slices.Equal(gotIDs, wantIDs) || !slices.Equal(run.Answer.Citations, wantIDs) || !strings.Contains(run.Answer.Text, tc.text) {
				t.Fatalf("%s：期望依据 %v、答复含 %q；实际依据 %v、答复 %+v", tc.input, wantIDs, tc.text, gotIDs, run.Answer)
			}
		})
	}
}
