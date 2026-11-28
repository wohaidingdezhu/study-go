# 购物车预检参考解

手算时可以给每个商品留一栏“本车还能买几件”。例如处理笔记本 2 本、笔 1 支后，本车还能买 3 本笔记本。最后一行只需与 3 比较。这样即使第一行用掉了整数能表示的最大库存，下一行再要 1 件，也会直接被拒绝。

下面分别给出完整的练习文件，用同一组检查核对。两种语言都先复制条目；本题条目的值是整数，修改新表的一项就能保留原库存。

```go
package cart

import "maps"

type Line struct {
	ProductID int
	Quantity  int
}

func CanFulfill(stock map[int]int, lines []Line) bool {
	if len(lines) == 0 {
		return false
	}
	remaining := maps.Clone(stock)
	for _, line := range lines {
		// 同款第二次出现时，读到的是本车前几行用过之后的余额。
		left, exists := remaining[line.ProductID]
		if line.ProductID <= 0 || line.Quantity <= 0 || !exists || line.Quantity > left {
			return false
		}
		remaining[line.ProductID] = left - line.Quantity
	}
	return true
}
```

```java
import java.util.HashMap;
import java.util.List;
import java.util.Map;

final class CartCheck {
    record Line(int productId, int quantity) {}

    static boolean canFulfill(Map<Integer, Integer> stock, List<Line> lines) {
        if (lines.isEmpty()) {
            return false;
        }
        var remaining = new HashMap<>(stock);
        for (Line line : lines) {
            // Integer 能保留查无商品时的 null。先检查存在性，再做数值比较。
            Integer left = remaining.get(line.productId());
            if (line.productId() <= 0 || line.quantity() <= 0 || left == null || line.quantity() > left) {
                return false;
            }
            remaining.put(line.productId(), left - line.quantity());
        }
        return true;
    }
}
```

**换一个规模。** 假设仓库有十万种商品，每车平均只有两行。这个版本每次都复制整张库存表，额外空间随商品总数增长。可以在空表里只记本车碰过的商品余额：某商品首次出现时才去原表读取，后续读取本车余额。写一个“上一次余额恰好为零、下一行又要一件”的用例，检验你区分了零余额和首次读取。

**回到真正的订单。** 两次预检都可能读到库存 1，两人都能看到“可购买”。本项目在下单事务内执行带 `stock >= quantity` 条件的更新，并检查实际更新了几行。能用快照解释页面结果，也能用数据库更新结果解释订单成败，才把两层业务连起来。[两笔订单抢最后一件](../../docs/last-item-postgres.md)
