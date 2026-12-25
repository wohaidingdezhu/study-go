// 从仓库根目录执行 (cd go && go run ./cmd/first-stock)。
// 和 Java 的 FirstStock.java 对照。这个小程序只做内存查询，不需要启动服务器。
package main

import (
	"fmt"     // 把结果打印到终端。
	"strconv" // 把商品编号从文字转成整数。
)

// 第 5 步：定义一种商品长什么样。定义本身不会替你创建商品。
type Product struct {
	ID    int
	Name  string
	Stock int
}

// 第 4 步：先看两个输入，再看 bool 返回值。只做判断，不改变库存。
func canBuy(stock, quantity int) bool {
	return quantity > 0 && stock >= quantity
}

// 第 8 步：网址里的商品编号最初是一段文字。转换失败与查无此商品要分别处理。
func describe(catalog map[int]Product, text string) string {
	id, err := strconv.Atoi(text)
	if err != nil || id <= 0 {
		return "编号格式不对"
	}

	// 第 7 步：同时拿到商品和存在标志。不能把库存 0 当成没有商品。
	item, ok := catalog[id]
	if !ok {
		return "没有这件商品"
	}
	return fmt.Sprintf("%s，库存 %d", item.Name, item.Stock)
}

// 实际运行从这里开始，遇到函数调用再去上面找对应定义。
func main() {
	// 第 2 步：名称、库存、是否有货，分别是文字、整数和布尔值。
	name := "笔记本"
	stock := 5
	available := stock > 0
	fmt.Println(name, stock, available)

	// 第 3 步：按条件选择其中一个分支。
	if available {
		fmt.Println("有货")
	} else {
		fmt.Println("已售罄")
	}

	// 第 4 步：只改购买数量，比较三次调用的结果。
	fmt.Println(canBuy(stock, 2), canBuy(stock, 6), canBuy(stock, 0))

	// 第 5 步：同一种结构可以存放两份不同的数据。
	book := Product{ID: 1, Name: name, Stock: stock}
	pen := Product{ID: 2, Name: "铅笔", Stock: 0}

	// 第 6 步：按列表顺序逐件取出。下划线表示这次不需要所在位置。
	items := []Product{book, pen}
	total := 0
	for _, item := range items {
		total += item.Stock
	}
	fmt.Println("库存合计", total)

	// 第 7、8 步：用商品号当键。每次传入一个编号字符串。
	catalog := map[int]Product{1: book, 2: pen}
	for _, text := range []string{"1", "2", "999", "abc"} {
		fmt.Println(text, describe(catalog, text))
	}
}
