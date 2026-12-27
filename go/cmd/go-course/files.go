package main

import (
	"fmt"
	"io"
	"os"
)

// P25
// T 是调用时确定的类型参数。相同代码既可取第一条库存，也可取第一条来源。
func first[T any](values []T) (T, bool) {
	if len(values) == 0 {
		var zero T
		return zero, false
	}
	return values[0], true
}
func p25() string {
	id, _ := first([]int{1, 2})
	name, _ := first([]string{"库存", "配送"})
	return fmt.Sprintf("%d · %s", id, name)
}

// P26
// 每次用独立临时文件模拟手册，读者不用先准备文件或猜当前目录。
func p26() string {
	f, err := os.CreateTemp("", "shop-guide-*")
	if err != nil {
		return err.Error()
	}
	defer os.Remove(f.Name())
	if _, err := f.WriteString("凭订单号退货"); err != nil {
		f.Close()
		return err.Error()
	}
	if err := f.Close(); err != nil {
		return err.Error()
	}
	data, err := os.ReadFile(f.Name()) // 得到字节，转成文字再显示。
	if err != nil {
		return err.Error()
	}
	return string(data)
}

// P27
func p27() string {
	// 写入系统新建的临时文件，练习结束后清理，不覆盖已有文件。
	f, err := os.CreateTemp("", "stock-*")
	if err != nil {
		return err.Error()
	}
	defer os.Remove(f.Name())
	defer f.Close()
	if _, err := f.WriteString("stock=5"); err != nil {
		return err.Error()
	}
	// 文件位置已到末尾。先回到开头，再核对刚写入的内容。
	if _, err := f.Seek(0, io.SeekStart); err != nil {
		return err.Error()
	}
	b, err := io.ReadAll(f)
	if err != nil {
		return err.Error()
	}
	return string(b)
}

// P28
func p28() string {
	// 先手算预期，再调用第 12 集的函数。真正由 go test 执行的断言在 main_test.go。
	got, ok := remaining(5, 2)
	if !ok || got != 3 {
		return "数量不符"
	}
	return fmt.Sprintf("预期 3，实际 %d", got)
}
