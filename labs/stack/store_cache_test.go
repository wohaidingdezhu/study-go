package main

import "testing"

func TestDecodeCachedProduct(t *testing.T) {
	// 商品编号固定为 1。先判断这条缓存能不能用，再比较允许展示的库存。
	cases := []struct {
		name  string
		body  string
		valid bool
		stock int
	}{
		{"sold_out", `{"id":1,"name":"Notebook","stock":0}`, true, 0},
		{"available", `{"id":1,"name":"Notebook","stock":5}`, true, 5},
		{"missing_stock", `{"id":1,"name":"Notebook"}`, false, 0},
		{"null_stock", `{"id":1,"name":"Notebook","stock":null}`, false, 0},
		{"missing_name", `{"id":1,"stock":0}`, false, 0},
		{"other_product", `{"id":2,"name":"Notebook","stock":0}`, false, 0},
		{"negative_stock", `{"id":1,"name":"Notebook","stock":-1}`, false, 0},
		{"invalid_json", `invalid-json`, false, 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			product, valid := decodeCachedProduct([]byte(tc.body), 1)
			if valid != tc.valid {
				t.Fatalf("accepted=%v, want %v", valid, tc.valid)
			}
			if valid && (product.ID != 1 || product.Name != "Notebook" || product.Stock != tc.stock) {
				t.Fatalf("wrong cached product: %+v", product)
			}
		})
	}
}
