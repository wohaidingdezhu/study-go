# Go 入门 · 从购物车到订单接口

准备 Go 1.22+。本页命令从仓库根目录运行。只做这部分不用 Docker。想学 Agent，请转到[进阶 Go 实验](../labs/stack/README.md)，那里使用单独的 Go 模块。

学完基础语法，可从[值和指针](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=pointer)顺着读到接口、并发、通道和取消。最后的 [Gin 查库存](../labs/gin-stock/main.go)使用独立的 Go 1.26 模块，[运行说明](../docs/topic-guide.md#用-go-把商品号变成一次查询)。

学完 HTTP 后，可以试试[登录、Cookie、权限与 JWT](../labs/access/README.md)。该示例独立运行，浏览器从 8094 端口向 8095 端口发请求。

## 跟视频一起学

从 [P01 · 运行第一行](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p01) 打开 34 集分集目录。查看[阶段和命令](cmd/go-course/README.md)。学完后用[文具店助手](cmd/ai-shop/README.md)把并发、HTTP 和工具调用连起来。

## 第一次读代码

先看 [Go 入门图解](https://wohaidingdezhu.github.io/study-go/#/basics/go)。第 1 步认识一条赋值语句，第 2～8 步拆开[查库存小程序](cmd/first-stock/main.go)，第 9 步再进订单服务。图解可直接阅读，下面的终端命令可以验证结果。

```bash
(cd go && go run ./cmd/first-stock)
```

先在源码里找到 `main`，只跟一次编号 2 的查询。程序把文字转成整数，按键找出铅笔，再读出 0。最后四行依次是下面四种情况。

```text
1 笔记本，库存 5
2 铅笔，库存 0
999 没有这件商品
abc 编号格式不对
```

小程序用两件商品演示查询。后面的 HTTP 入门服务只初始化 1 号商品，查询 2 号会返回 404。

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
