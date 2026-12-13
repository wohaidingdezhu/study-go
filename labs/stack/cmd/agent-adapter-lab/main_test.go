package main

import (
	"slices"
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
