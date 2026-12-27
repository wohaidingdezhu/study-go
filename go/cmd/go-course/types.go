package main

import (
	"encoding/json"
	"fmt"
)

// P15
// 结构体把同一件商品的不同类型字段组织在一起。
type item struct {
	Name  string
	Stock int
}

func p15() string {
	pen := item{Name: "铅笔", Stock: 2}
	return fmt.Sprintf("%s %d 支", pen.Name, pen.Stock)
}

// P16
// 嵌入字段可以提升选择器。这里组合了商品信息，没有类的父子继承链。
type listing struct {
	item
	ID int
}

func (p *listing) restock(n int) { p.Stock += n } // 观察接收者类型里是否有 *。
func p16() string {
	p := listing{item: item{Name: "笔记本", Stock: 5}, ID: 1}
	p.restock(2)
	return fmt.Sprint(p.Stock)
}

// P17
func p17() string {
	// 字段需导出。json 标签指定传给网页的名字。
	msg := struct {
		Stock int `json:"stock"`
	}{Stock: 5}
	b, err := json.Marshal(msg)
	if err != nil {
		return err.Error()
	}
	return string(b)
}

// P18
// 留意 int 前有没有等号。有等号是别名，没有等号是定义新类型。
type productID int
type number = int

func p18() string {
	var raw number = 1
	id := productID(raw) // 显式转换，提醒读者这是商品编号。
	return fmt.Sprintf("%T → %T", raw, id)
}

// P19
// 接口只要求一个方法。实现了它的类型可以直接赋给接口变量。
type reader interface{ ReadStock() int }
type localStock int

func (n localStock) ReadStock() int { return int(n) }
func p19() string {
	var store reader = localStock(5)
	return fmt.Sprint(store.ReadStock())
}
