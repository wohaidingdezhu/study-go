package cart

// Line 表示购物车的一行。同一商品可能出现多次，每行数量都是本次想买的件数。
type Line struct {
	ProductID int
	Quantity  int
}

// CanFulfill 只预检这份库存快照。调用方还会用同一份库存检查其他购物车。
func CanFulfill(stock map[int]int, lines []Line) bool {
	// TODO：检查整车是否买得齐，保留传入的库存。先从只有一行的购物车开始。
	return false
}
