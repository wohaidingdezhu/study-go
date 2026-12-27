package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"reflect"
	"runtime"
	"strings"
	"time"

	"study-go/order"
)

// P29
func p29() string {
	stock := 5
	// 反射让程序运行时检查值。必须取得指向原变量的可写位置，才能改变它。
	field := reflect.ValueOf(&stock).Elem()
	if field.CanSet() && field.Kind() == reflect.Int {
		field.SetInt(3)
	}
	return fmt.Sprint(stock)
}

// P30
type row struct {
	ID    int `db:"id"`
	Stock int `db:"stock"`
}

func p30() string {
	// Type 看字段说明，Value 看本行的数据。字段编号从 0 开始。
	v := reflect.ValueOf(row{ID: 1, Stock: 5})
	index := 1 // 同一个下标同时决定列名和对应的值。
	label := v.Type().Field(index).Tag.Get("db")
	return fmt.Sprintf("%s=%d", label, v.Field(index).Int())
}

// P31
func p31() string {
	v := reflect.ValueOf(row{ID: 1, Stock: 5})
	var fields []string
	var args []any
	for i := 0; i < v.NumField(); i++ {
		// 列名由代码里固定的结构体标签提供。数值单独传，不拼进 SQL。
		fields = append(fields, v.Type().Field(i).Tag.Get("db"))
		args = append(args, v.Field(i).Interface())
	}
	// 这里只展示 MySQL 风格的两个占位符，不连接数据库。
	sql := "INSERT INTO products (" + strings.Join(fields, ",") + ") VALUES (?,?)"
	return fmt.Sprintf("%s %v", sql, args)
}

// P32
func p32() string {
	// 只监听本机，让系统分配空闲端口。用同一进程内的两端完成一次 TCP 通信。
	address := &net.TCPAddr{IP: net.IPv4(127, 0, 0, 1)}
	listener, err := net.ListenTCP("tcp4", address)
	if err != nil {
		return err.Error()
	}
	defer listener.Close()
	deadline := time.Now().Add(3 * time.Second)
	if err := listener.SetDeadline(deadline); err != nil {
		return err.Error()
	}
	go func() {
		conn, err := listener.Accept()
		if err != nil {
			return
		}
		defer conn.Close()
		conn.SetDeadline(deadline)
		io.WriteString(conn, "stock=5")
	}()
	client, err := net.DialTimeout("tcp4", listener.Addr().String(), 3*time.Second)
	if err != nil {
		return err.Error()
	}
	defer client.Close()
	client.SetDeadline(deadline)
	// TCP 是字节流。这一例把对端关闭连接用作结束标志。
	data, err := io.ReadAll(client)
	if err != nil {
		return err.Error()
	}
	return string(data)
}

// P33
func p33() string {
	return queryProduct("/products/1")
}

func queryProduct(path string) string {
	// 复用订单项目的处理器。Recorder 记录 HTTP 响应，不需要另开端口。
	handler := order.HTTPServer("", order.NewMemoryStore()).Handler
	req := httptest.NewRequest(http.MethodGet, path, nil)
	reply := httptest.NewRecorder()
	handler.ServeHTTP(reply, req)
	// 404 的正文只有错误信息。若直接解码成 Product，缺失的 Stock 会保留零值。
	if reply.Code == http.StatusNotFound {
		return "HTTP 404，没找到商品"
	}
	if reply.Code != http.StatusOK {
		return fmt.Sprintf("HTTP %d，查询失败", reply.Code)
	}
	var product order.Product
	if err := json.Unmarshal(reply.Body.Bytes(), &product); err != nil {
		return err.Error()
	}
	return fmt.Sprintf("HTTP %d，库存 %d", reply.Code, product.Stock)
}

// P34
func p34() string {
	// 产物运行时能报告它面向的系统和处理器。具体名称随机器变化。
	target := runtime.GOOS + "/" + runtime.GOARCH
	if strings.HasPrefix(target, "/") || strings.HasSuffix(target, "/") {
		return "平台未知"
	}
	return "程序已启动"
}
