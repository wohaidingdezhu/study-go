package main

// Example 的 Output 注释会被 go test 核对。每轮从同一份初始库存开始。
func Example() {
	initial := stock
	defer func() { stock = initial }()
	stock = 5
	main()
	// Output:
	// 笔记本 已售 0
	// 预览剩余 3
	// 包里看到 5
	// 确认剩余 3
	// 包里看到 3
}
