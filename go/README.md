# Go 入门 · 从购物车到订单接口

准备 Go 1.22+。本页命令从仓库根目录运行。只做这部分不用 Docker。想学 Agent，请转到[进阶 Go 实验](../labs/stack/README.md)，那里使用单独的 Go 模块。

## 先算一笔账

```bash
(cd go && go run ./cmd/basics)
```

第一行应为 `total: 2700 cents`。打开 [main.go](cmd/basics/main.go)，按 main → total → subtotal 读一遍。把第一件商品的数量从 2 改成 3，先猜总价再运行，预期为 3900 分。试完恢复数量，方便和 [Java 版本](../java/README.md) 对照。

## 让浏览器来查商品

```bash
(cd go && go run ./cmd/orders)
```

保持终端运行，打开 [1 号商品](http://127.0.0.1:8080/products/1)。首次查询应看到 Notebook，库存为 5。把地址末尾的 1 换成 999，观察查无商品时的回复。按 Ctrl+C 停止，重启后内存订单和库存会重置。

| 要追的问题 | 打开这里 |
| --- | --- |
| 为什么监听 8080 | [启动入口](cmd/orders/main.go) |
| URL 怎样变成查询 | [路由与 HTTP 处理](order/http.go) |
| 库存怎样扣减，重试时怎样找回原订单 | [内存存储](order/store.go) |
| 怎样用测试验证接口行为 | [HTTP 测试](order/http_test.go) |

另开终端运行测试。测试自行准备数据，无需启动上面的服务。

```bash
(cd go && go test -v ./order -run '^TestHTTP')
```

下一步做[下单和重试](../docs/02-http.md#亲手创建订单并重试)，或用[双语言练习](../exercises/README.md)独立写一次库存查询。
