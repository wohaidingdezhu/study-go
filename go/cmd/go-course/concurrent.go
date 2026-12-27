package main

import (
	"context"
	"fmt"
	"strconv"
	"sync"
	"time"
)

// P20
func p20() string {
	var group sync.WaitGroup
	var answer string
	group.Add(1) // 在启动前登记任务，避免 Wait 提前结束。
	go func() {
		defer group.Done()
		answer = "查到商品"
	}()
	group.Wait() // 等写入完成后再读，避免读写竞争。
	return answer
}

// P21
func p21() string {
	count := make(chan int) // 无缓冲通道。发送和接收双方会在交接时同步。
	go func() { count <- 5 }()
	n := <-count
	return fmt.Sprintf("收到 %d", n)
}

// P22
func p22() string {
	// 没有发送者，模拟工具一直不回信。超时后退出，不会卡住程序。
	reply := make(chan string)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Millisecond)
	defer cancel()
	select {
	case value := <-reply:
		return value
	case <-ctx.Done():
		return "等待超时"
	}
}

// P23
func p23() string {
	var seen sync.Map
	var group sync.WaitGroup
	// LoadOrStore 把检查和首次写入合成一次操作，最后统计有几个不同的键。
	for i := 0; i < 2; i++ {
		group.Add(1)
		go func() {
			defer group.Done()
			seen.LoadOrStore("lesson-1", "已登记")
		}()
	}
	group.Wait()
	count := 0
	seen.Range(func(k, v any) bool { count++; return true })
	return fmt.Sprintf("登记了 %d 次", count)
}

// P24
// 用户填错编号属于预期错误，优先用 error 处理。panic 会中断正常流程。
// 此处只演示在当前 goroutine 的延迟函数中恢复一次人为故障。
func boundary() (status string) {
	defer func() {
		if recover() != nil {
			status = "已捕获故障"
		}
	}()
	panic("示例故障")
}
func p24() string {
	if _, err := strconv.Atoi("abc"); err != nil {
		return "编号无效；" + boundary()
	}
	return "编号有效"
}
