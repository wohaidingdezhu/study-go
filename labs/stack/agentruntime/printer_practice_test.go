//go:build practice

package agentruntime

import (
	"context"
	"encoding/json"
	"os"
	"slices"
	"strings"
	"testing"
)

// 第 5 天的练习验收。加 -tags practice 才运行，起步代码没有打印机手册时会有两项失败。
func TestPrinterManual(t *testing.T) {
	// 和网页共用问题和预期，避免两边对“哪一台打印机”有不同理解。
	var manual struct {
		ID, Text string
		Cases    []struct {
			Label, Question string
			Relevant        bool
		}
	}
	data, err := os.ReadFile("testdata/printer.json")
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(data, &manual); err != nil {
		t.Fatal(err)
	}
	if len(manual.Cases) != 4 || manual.ID == "" || manual.Text == "" {
		t.Fatal("练习样本缺少问题、手册编号或原文")
	}
	for _, tc := range manual.Cases {
		t.Run(tc.Label, func(t *testing.T) {
			// 沿用真实的工具调用流程。先看执行器取回的资料，再检查助手引用的编号。
			run := Trace(context.Background(), DefaultEngine(), tc.Question)
			if run.Status != Succeeded || len(run.Events) != 3 || run.Answer == nil {
				t.Fatalf("期望助手走完三步，实际状态 %s，错误 %s", run.Status, run.Error)
			}
			result, ok := run.Events[1].Data.(Observation)
			if !ok || result.Tool != "retrieve_runbook" {
				t.Fatalf("没有找到查手册的结果，实际事件 %+v", run.Events[1])
			}
			t.Logf("%s  工具返回 %d 条，回答引用 %v", tc.Question, len(result.Evidence), run.Answer.Citations)
			if !tc.Relevant {
				if len(result.Evidence) != 0 || len(run.Answer.Citations) != 0 {
					t.Fatalf("误检。这个问题不适用打印机手册，检查关键词是否太宽。实际资料 %+v", result.Evidence)
				}
				return
			}
			if len(result.Evidence) == 0 {
				t.Fatal("漏检。检查是否已经添加手册，以及问题中是否完整出现了某个关键词。")
			}
			want := Evidence{ID: manual.ID, Text: manual.Text}
			if !slices.Equal(result.Evidence, []Evidence{want}) {
				t.Fatalf("应只命中一条手册 %+v，实际 %+v。核对编号、原文和重复条目。", want, result.Evidence)
			}
			if !slices.Equal(run.Answer.Citations, []string{manual.ID}) || !strings.Contains(run.Answer.Text, manual.Text) {
				t.Fatalf("查到了正确的资料，再核对最终回答和引用 %+v", run.Answer)
			}
		})
	}
}
