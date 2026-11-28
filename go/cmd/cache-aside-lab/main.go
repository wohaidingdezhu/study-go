// 用整数秒表示逻辑时间，按固定顺序重放两个请求，无需等待线程调度。
package main

import "fmt"

const ttl = 20

type entry struct {
	stock, expiresAt int
}

type shop struct {
	db    int
	cache *entry // nil 表示没有条目，库存为 0 仍可以是一条有效缓存。
}

func (s *shop) fill(snapshot, now int) {
	// A 保存的是当时读到的库存。TTL 从这次回填写入时开始计算。
	s.cache = &entry{stock: snapshot, expiresAt: now + ttl}
}

func (s *shop) read(now int) (int, string) {
	if s.cache != nil && now < s.cache.expiresAt {
		return s.cache.stock, "HIT"
	}
	s.fill(s.db, now)
	return s.db, "MISS"
}

func run(name string, delayed bool) {
	s := shop{db: 5}
	snapshot := s.db // t=0，A 查空缓存后读库，将读到的整数保留到回填步骤。
	fmt.Printf("[%s] t=0 A reads DB=%d\n", name, snapshot)
	fillTime := 0
	if !delayed {
		s.fill(snapshot, fillTime)
	}
	// t=4，B 买一件，先提交新库存，再删除缓存。
	s.db--
	s.cache = nil
	if delayed {
		fillTime = 8
		s.fill(snapshot, fillTime)
	}
	fmt.Printf("B commits at 4; A fills at %d\n", fillTime)
	for _, now := range []int{9, 21, 28} {
		stock, source := s.read(now)
		fmt.Printf("t=%d %s display=%d db=%d\n", now, source, stock, s.db)
	}
}

func main() {
	run("early-fill", false)
	run("late-fill", true)
}
