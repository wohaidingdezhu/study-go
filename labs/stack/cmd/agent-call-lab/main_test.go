package main

import (
	"encoding/json"
	"os"
	"reflect"
	"testing"
)

func TestPair(t *testing.T) {
	calls := []call{{"A", "缓存"}, {"B", "烤面包"}}
	a := result{"A", []string{"cache-fallback"}}
	b := result{"B", []string{}}
	// 必须比较整份结果。只断言编号顺序，发现不了把两段证据放反的问题。
	for _, test := range []struct {
		name     string
		calls    []call
		arrivals []result
		want     []result
		failure  string
	}{
		{"in_order", calls, []result{a, b}, []result{a, b}, ""},
		{"reverse", calls, []result{b, a}, []result{a, b}, ""},
		{"duplicate", calls, []result{b, b}, nil, "重复结果 B"},
		{"missing", calls, []result{a}, nil, "缺少结果 B"},
		{"unknown", calls, []result{{ID: "C"}, a}, nil, "未知编号 C"},
		{"blank_request", []call{{ID: " "}}, nil, nil, "调用编号为空"},
		{"duplicate_request", []call{calls[0], calls[0]}, nil, nil, "调用编号重复 A"},
	} {
		t.Run(test.name, func(t *testing.T) {
			got, err := pair(test.calls, test.arrivals)
			if err != nil && test.failure == "" {
				t.Fatalf("本应正常回填，却报告了 %v。请核对每份结果的编号和证据条数", err)
			}
			if test.failure != "" && (err == nil || err.Error() != test.failure) {
				t.Fatalf("实际错误 %v，预期 %q", err, test.failure)
			}
			if !reflect.DeepEqual(got, test.want) {
				t.Fatalf("回填结果 %v，预期 %v", got, test.want)
			}
		})
	}
}

// 浏览器展示的是这段 Go 程序的输出，改动手册或故障样例后要同步检查网页。
func TestWebSamples(t *testing.T) {
	data, err := examples()
	if err != nil {
		t.Fatal(err)
	}
	raw, err := os.ReadFile("../../../../web/src/call-samples.json")
	if err != nil {
		t.Fatal(err)
	}
	var saved lesson
	if err := json.Unmarshal(raw, &saved); err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(data, saved) {
		t.Fatal("网页样例与 Go 输出不同，请核对 go run ./cmd/agent-call-lab -json")
	}
}
