package main

import (
	"context"
	"errors"
	"testing"

	"study-go/order"
)

func TestRejectInvalidOrderBeforeTransaction(t *testing.T) {
	// 故意不初始化连接池。如果校验晚于开事务，测试就会失败。
	s := &orderStore{}
	for _, qty := range []int{-2, 0, 101} {
		_, created, err := s.Create(context.Background(), "test", order.Request{ProductID: 1, Quantity: qty})
		if created || !errors.Is(err, order.ErrInvalidOrder) {
			t.Fatalf("quantity=%d created=%t err=%v", qty, created, err)
		}
	}
}
