// 从仓库根目录执行 (cd go && go run ./cmd/go-course 6)，数字对应 B 站分集。
package main

import (
	"fmt"
	"os"
	"strconv"
)

// 只运行选中的一例。每个函数返回字符串，终端和自动测试读到的就是同一份结果。
var lessons = []func() string{
	p01, p02, p03, p04, p05, p06, p07, p08, p09, p10,
	p11, p12, p13, p14, p15, p16, p17, p18, p19, p20,
	p21, p22, p23, p24, p25, p26, p27, p28, p29, p30, p31, p32, p33, p34,
}

func main() {
	if len(os.Args) == 2 {
		n, err := strconv.Atoi(os.Args[1])
		if err == nil && n >= 1 && n <= len(lessons) {
			fmt.Println(lessons[n-1]())
			return
		}
	}
	fmt.Fprintf(os.Stderr, "请指定 1 到 %d 的集数，例如 go run ./cmd/go-course 6\n", len(lessons))
	os.Exit(2)
}
