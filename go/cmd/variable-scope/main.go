// 在教材仓库根目录运行 (cd go && go run ./cmd/variable-scope)。
package main

import "fmt"

// 函数外可以用 var 分组声明包级变量。同一个包里的函数都能使用它们。
// 普通打印语句和 := 短变量声明要放在函数内。
var (
	name  string = "笔记本" // 显式写出类型。
	stock        = 5     // 根据右侧的 5 推断为 int。
)

func report() {
	// 本函数没有声明 stock，按名字找到的是包级变量。
	fmt.Println("包里看到", stock)
}

func preview(sold int) {
	// 先读右边的包级 stock，再在当前函数内声明一个同名局部变量。
	stock := stock - sold
	fmt.Println("预览剩余", stock)
}

func confirm(sold int) {
	// 本函数没有同名局部变量，等号直接更新包级 stock。
	stock = stock - sold
	fmt.Println("确认剩余", stock)
}

func main() {
	var sold int // 先声明，整数的初始值是 0。
	fmt.Println(name, "已售", sold)
	sold = 2 // 给已声明的变量赋值。
	preview(sold)
	report() // 预览只动了局部变量，这里仍然打印 5。
	confirm(sold)
	report() // 确认后包级变量真的变了，这里打印 3。
}
