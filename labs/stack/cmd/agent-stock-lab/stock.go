package main

import (
	"context"

	"study-go-stack/agentruntime"
)

// 商品编号是字符串。2 号仍有商品记录，只是库存数量为零。
var inventory = map[string]int{"1": 5, "2": 0}

func lookupStock(ctx context.Context, id string) ([]agentruntime.Evidence, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	// TODO：用 count, found := inventory[id] 取出数量和存在标记。
	// 查无商品时返回空结果。查到时返回一条依据，例如 ID 为 stock-1，Text 为“库存 5 本”。
	// 可以导入 fmt，用 fmt.Sprintf("库存 %d 本", count) 组合文字。
	return nil, nil
}
