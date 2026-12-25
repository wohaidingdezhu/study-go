package main

import "testing"

// 商品存在性与库存多少是两个问题。对照 Java 版 FirstStockTest 的同一组输入。
func TestDescribe(t *testing.T) {
	catalog := map[int]Product{
		1: {ID: 1, Name: "笔记本", Stock: 5},
		2: {ID: 2, Name: "铅笔", Stock: 0},
	}
	for input, want := range map[string]string{
		"1":   "笔记本，库存 5",
		"2":   "铅笔，库存 0",
		"999": "没有这件商品",
		"abc": "编号格式不对",
		"0":   "编号格式不对",
	} {
		if got := describe(catalog, input); got != want {
			t.Errorf("describe(%q) = %q, want %q", input, got, want)
		}
	}
}

func TestCanBuy(t *testing.T) {
	// 只剩 5 本时，恰好买完允许，多买或买 0 本都要拒绝。
	for quantity, want := range map[int]bool{2: true, 5: true, 6: false, 0: false} {
		if canBuy(5, quantity) != want {
			t.Errorf("quantity %d: want %v", quantity, want)
		}
	}
}
