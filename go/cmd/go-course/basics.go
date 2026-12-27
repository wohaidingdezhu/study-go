package main

import (
	"fmt"
	"runtime"
	"strings"
	"unicode/utf8"
)

// P01
// main 选择本集，调用 p01。return 把这行文字交回 main 打印。
func p01() string {
	return "文具店开门了"
}

// P02
// 运行时报告处理器类别，具体架构依电脑而异。这里只检查能否读到。
func p02() string {
	return fmt.Sprint("能识别架构：", runtime.GOARCH != "")
}

// P03
func p03() string {
	stock := 5        // 首次声明，Go 从 5 推断出 int。
	stock = stock - 2 // 用等号更新同一个变量。
	return fmt.Sprint(stock)
}

// P04
func p04() string {
	var count int
	// 用一行固定输入代替键盘。&count 告诉扫描器把数字填到哪里。
	if _, err := fmt.Fscan(strings.NewReader("2"), &count); err != nil {
		return "数量无效"
	}
	return fmt.Sprintf("买 %d 本", count)
}

// P05
func p05() string {
	name := "铅笔"
	// 中文在 UTF-8 中可能占多个字节。码点数也不总等于人眼看到的字形数。
	return fmt.Sprintf("%d 字节，%d 个码点", len(name), utf8.RuneCountInString(name))
}

// P06
func p06() string {
	shelf := [3]int{5, 0, 8} // 长度 3 属于数组类型。
	front := shelf[:2]       // 切片引用同一块底层数组，包含下标 0、1。
	front[0]--               // 透过切片写入，数组也会看到。
	return fmt.Sprint(shelf)
}

// P07
func p07() string {
	stock := map[int]int{1: 5, 2: 0}
	count, found := stock[2] // 数量为零时要再看 found。
	_, other := stock[999]   // 没有记录，第二个返回值才是关键。
	return fmt.Sprintf("%d，%t，%t", count, found, other)
}

// P08
func p08() string {
	stock, want := 5, 6
	// 拒绝不合法或超过现存量的购买。这里仅判断，不写库。
	if want <= 0 || want > stock {
		return "无法购买"
	}
	return "可以买"
}

// P09
func p09() string {
	tool := "stock"
	// 匹配一个分支就结束。未知工具走 default。
	switch tool {
	case "stock":
		return "查库存"
	case "manual":
		return "翻手册"
	default:
		return "拒绝调用"
	}
}

// P10
func p10() string {
	total := 0
	// range 依次给出下标、元素。这里只用元素，所以用 _ 忽略下标。
	for _, n := range []int{5, 0, 8} {
		total += n
	}
	return fmt.Sprint(total)
}

// P11
func p11() string {
	var picked []int
	for _, count := range []int{0, 5, 2, 9} {
		if count == 0 {
			continue
		} // 跳过当前这次，继续找。
		picked = append(picked, count)
		if len(picked) == 2 {
			break
		} // 数量已够，停止整个循环。
	}
	return fmt.Sprint(picked)
}

// P12
// 参数按声明的顺序对应调用方。返回剩余量和能否购买，避免用负数暗示失败。
func remaining(stock, want int) (int, bool) {
	if want <= 0 || want > stock {
		return stock, false
	}
	return stock - want, true
}
func p12() string {
	n, ok := remaining(5, 2)
	return fmt.Sprintf("%d，%t", n, ok)
}

// P13
// Go 的参数都按值复制。复制整数只改副本，复制地址仍能找到原变量。
func deductCopy(n int) int {
	return n - 2 // 调用者自己决定要不要接住这个结果。
}
func deductAt(n *int) {
	*n -= 2 // 根据地址，直接修改调用者的整数。
}
func p13() string {
	stock := 5
	deductCopy(stock)
	before := stock
	deductAt(&stock)
	return fmt.Sprintf("%d → %d", before, stock)
}

// P14
var opening string

// 这个包初始化时就会调用 init，在 main 之前完成，函数里只做轻量设置。
func init() { opening = "开店" }
func p14() (log string) {
	log = opening
	defer func() { log += " → 关店" }() // 留意登记和实际写入的时间。
	log += " → 查货"
	return
}
