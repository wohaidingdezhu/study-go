package main

import (
	"encoding/json"
	"fmt"
	"os"
	"testing"
)

// P28 的实际测试。手算期望值，再把规则交给第 12 集的函数执行。
func TestRemaining(t *testing.T) {
	for _, tc := range []struct {
		want, left int
		ok         bool
	}{
		{2, 3, true},  // 普通购买
		{5, 0, true},  // 恰好卖完
		{0, 5, false}, // 无效数量
		{6, 5, false}, // 库存不足
	} {
		got, ok := remaining(5, tc.want)
		if got != tc.left || ok != tc.ok {
			t.Errorf("买 %d 本：期望 %d %t，实际 %d %t", tc.want, tc.left, tc.ok, got, ok)
		}
	}
}

// 网页图解的最后一格和命令行必须一致。后续改动示例时用这项检查发现偏差。
func TestCourse(t *testing.T) {
	data, err := os.ReadFile("../../../contracts/go-course.json")
	if err != nil {
		t.Fatal(err)
	}
	var examples []struct {
		Part   int
		Output string
	}
	if err := json.Unmarshal(data, &examples); err != nil {
		t.Fatal(err)
	}
	if len(examples) != len(lessons) {
		t.Fatal("示例数量和分集数不一致")
	}
	for i, example := range examples {
		t.Run(fmt.Sprintf("P%02d", i+1), func(t *testing.T) {
			got := lessons[i]()
			if example.Part != i+1 || got != example.Output {
				t.Fatalf("页面期望 %s，运行得到 %s", example.Output, got)
			}
		})
	}
}
