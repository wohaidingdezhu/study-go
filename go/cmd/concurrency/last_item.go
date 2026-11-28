package main

import (
	"fmt"
	"sync"
)

// 反例中每次读写都拿锁，但两次拿锁之间，之前看到的库存可能已过期。
func (inventory *Inventory) reserveFromSnapshot(bothRead *sync.WaitGroup) bool {
	inventory.mu.Lock()
	seen := inventory.stock
	inventory.mu.Unlock()

	// 等两位买家都读完再继续，让这次交错每次都能复现。等待时必须已释放库存锁。
	bothRead.Done()
	bothRead.Wait()
	if seen == 0 {
		return false
	}
	inventory.mu.Lock()
	inventory.stock = seen - 1
	inventory.mu.Unlock()
	return true
}

func compareLastItem() {
	for _, mode := range []string{"split", "atomic"} {
		inventory := Inventory{stock: 1}
		reserve := inventory.reserve
		if mode == "split" {
			var bothRead sync.WaitGroup
			bothRead.Add(2)
			reserve = func() bool { return inventory.reserveFromSnapshot(&bothRead) }
		}

		results := make(chan bool, 2)
		for buyer := 0; buyer < 2; buyer++ {
			go func() { results <- reserve() }()
		}
		sold := 0
		for buyer := 0; buyer < 2; buyer++ {
			if <-results {
				sold++
			}
		}
		// 同时核对成功数和余量，单看 stock=0 会漏掉多卖的一件。
		fmt.Printf("%s: succeeded=%d stock=%d\n", mode, sold, inventory.stock)
	}
}
