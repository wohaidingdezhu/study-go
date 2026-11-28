package cart

import (
	"maps"
	"math"
	"testing"
)

func TestCanFulfill(t *testing.T) {
	cases := []struct {
		name  string
		lines []Line
		want  bool
	}{
		{"一行买光", []Line{{1, 5}}, true},
		{"另一商品独立计数", []Line{{1, 4}, {2, 2}}, true},
		{"隔行同款恰好够", []Line{{1, 2}, {2, 1}, {1, 3}}, true},
		{"隔行同款多一件", []Line{{1, 2}, {2, 1}, {1, 4}}, false},
		{"商品缺失", []Line{{999, 1}}, false},
		{"商品售罄", []Line{{3, 1}}, false},
		{"空车", nil, false},
		{"数量为零", []Line{{1, 0}}, false},
		{"数量为负", []Line{{1, 1}, {2, -1}}, false},
		{"编号无效", []Line{{0, 1}}, false},
		{"大数量累加越界", []Line{{4, math.MaxInt}, {4, 1}}, false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			// 放入编号 0 是为了单独验证编号规则；大整数用例检查累加时是否发生溢出。
			stock := map[int]int{0: 5, 1: 5, 2: 2, 3: 0, 4: math.MaxInt}
			before := maps.Clone(stock)
			got := CanFulfill(stock, tc.lines)
			if got != tc.want {
				t.Errorf("得到 %t，预期 %t", got, tc.want)
			}
			// 成功和中途失败都检查原表，防止后面的请求读到这次预检的局部结果。
			if !maps.Equal(stock, before) {
				t.Errorf("预检改动了原库存：之前 %v，现在 %v", before, stock)
			}
		})
	}
}
