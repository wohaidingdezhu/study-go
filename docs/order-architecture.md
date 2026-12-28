# 买两本笔记本，代码从哪里读？

打开[后端分层图解](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=layers)，从 5 本库存开始。先只跟一笔购买，看到库存减成 3，再读失败和重试。想直接看结果，可以跳到[七次请求回放](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-flow)。

## 一次请求走过哪些代码

```text
网页  POST /orders   商品号 1，数量 2，购买标记 lesson-1
  ↓
日志中间件  记下开始时间和本次请求编号
  ↓
路由 / 处理函数  选择下单入口，解析 JSON，检查请求头和字段
  ↓
订单规则  商品号为正，数量为 1 到 100 的整数
  ↓
存储实现  查购买标记 → 核对商品与库存 → 扣 2 本并存订单
  ↓
HTTP 响应  201 Created，Location 指向 /orders/1
  ↓
网页可按地址查询订单。中间件记录本次请求的状态和耗时。
```

这张图按职责分段。实际程序里，有些职责住在同一个函数里。Go 和 Java 入门版是两个可独立启动的服务，**各自拥有库存**。在 8080 买 2 本，8081 仍可能显示 5 本。

| 你想找的代码 | Go 入口 | Java 入口 | 读到哪里先停 |
| --- | --- | --- | --- |
| 服务怎样启动 | [main](../go/cmd/orders/main.go) | [OrderServer.main](../java/src/main/java/study/OrderServer.java) | 找到监听端口和传入的处理函数 |
| 谁记录状态和耗时 | [logRequests](../go/order/request_log.go) | [handle](../java/src/main/java/study/OrderServer.java) | 看调用下一个函数前后分别做了什么 |
| 谁接收购买数量 | [POST /orders](../go/order/http.go) | [route 和 create](../java/src/main/java/study/OrderServer.java) | 找到 productId 和 quantity |
| 谁检查数量范围 | [ValidateOrder](../go/order/store.go) | [Request 构造器](../java/src/main/java/study/MemoryStore.java) | 看数量不合法时哪一行提前返回或抛异常 |
| 谁真正写入数据 | [MemoryStore.Create](../go/order/store.go) | [MemoryStore.create](../java/src/main/java/study/MemoryStore.java) | 观察查旧订单、检查库存、扣减和保存的先后顺序 |
| 谁解释失败 | [writeResult](../go/order/http.go) | [handle 中捕获 Rejected](../java/src/main/java/study/OrderServer.java) | 找到状态码和正文中 error 字段的来源 |

### 为什么需要多处检查

假设店员在页面上只能选正数，但明天增加了一个自动下单任务，可以在程序里直接调用存储。如果只有网页和 HTTP 入口限制数量，后台任务传入 −2 就会把 5 减成 7。

- HTTP 入口负责输入格式。JSON 里的 `"2"` 是文字，当前接口要求整数。
- 数量规则只需要输入就能判断。Go 的内存版和 PostgreSQL 版调用相同的校验函数。Java 的 Request 在构造时检查，创建成功的请求对象已经通过范围校验。
- 库存必须在实际写入时判断。一个小时前看到 5 本，并不能保证现在还能买到 5 本。内存版在同一把锁里判断并扣减，进阶版在事务内做带条件的更新。

### 为什么有三个编号

| 编号 | 对应哪件事 | 超时重试时怎样处理 |
| --- | --- | --- |
| X-Request-ID | 排查某一次 HTTP 调用 | 第 2 步用 req-02，第 4 步重试用 req-04。每次响应都带回对应编号 |
| Idempotency-Key | 一次购买意图 | 同一次购买重试时保留原键和参数，主动再买才换新键 |
| 订单 ID | 已保存的订单 | 重试命中时取回原订单，拿它查询详情 |

打开[第 4 步的重试](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-flow&case=replay)，展开「看请求和响应中的关键字段」。假设第 2 步已扣库存，顾客却因断网没看到结果。再发一次时，请求编号变了，购买标记和商品、数量保持原样。服务按标记找回订单 1，返回 200，库存仍有 3 本。点「看 Go 源码」或「看 Java 源码」会高亮提前返回的那一行，点左上角就能回到原步骤。

看到 409，继续看响应中的 error。第 5 步是同一键对应不同数量，应先核对原购买。第 6 步是库存不足，应提示剩余库存。两次都没有新增订单。

## 哪些部分可以替换，哪些必须一起改

**替换存储。** Go 的 [HTTPServer](../go/order/http.go) 依赖 [Store 接口](../go/order/store.go)。入门版在启动时传入 MemoryStore，[进阶版](../labs/stack/main.go)传入 [PostgreSQL 存储](../labs/stack/store.go)。只有内存版用进程锁，数据库版通过事务和条件更新协调写入，还要处理发件箱和缓存。Java 入门版直接创建 MemoryStore，[Spring 版](../labs/spring-orders/src/main/java/study/springorders/OrderController.java)则通过构造器接收服务依赖。不要把这些独立程序当作同一个服务中的连续步骤。

**改变规则。** 比如上限改为 50，要同步两种语言的业务规则、上限附近的测试和教材。无需为了改一个数字就把系统拆成多个服务。引入跨库存、优惠、支付的流程时，可以再将业务编排提取到独立的服务层，避免写进每个 HTTP 入口。

**接入登录。** [登录实验](../labs/access/README.md)单独运行。订单入门版没有账号体系。若要让顾客或 Agent 访问真实订单，服务端还需要从可信身份取得用户、检查订单归属、按用户隔离幂等键，再考虑对外开放。当前教学程序保持本机使用。

## 自己验证

在仓库根目录任选一条命令。Go 1.22+ 的测试在进程内调用真实处理函数。Java 需要 JDK 21 和 Maven，测试使用系统分配的临时回环端口。两者都不修改你正在运行的服务。

```sh
(cd go && go test -count=1 -v ./order -run '^TestOrderFlow$')
mvn -f java/pom.xml -Dtest=OrderHttpTest#orderFlow test
```

预期 7 次请求依次得到 400、201、200、200、409、409、404。最终库存 3，订单 1 笔。Go 会打印每一步的库存和订单数，Java 会自动断言并报告 BUILD SUCCESS。

网页从[共用样例](https://github.com/wohaidingdezhu/study-go/blob/main/contracts/order-flow.json)读取固定数据。[Go 测试](../go/order/flow_test.go)和 [Java 测试](../java/src/test/java/study/OrderHttpTest.java)逐条核对响应、Location、库存和订单数。验证覆盖两个内存版。实际数据库提交、消息投递和通知落库请继续看[跟踪一笔订单](07-trace-an-order.md)。

## 下单之后，取消两次会发生什么

在[订单状态实验](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-state)继续使用这组数字。独立实验表增加了用户编号和状态，不改变前面 Go 和 Java 的接口。先试「本人取消」两次，看第二次的 WHERE 为什么匹配不到订单。再从头试「回补失败」，看订单能否一起恢复。

[并发与事务图解](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-transaction)把两次更新放到同一事务。网页用 SQLite 顺序执行，想让两次操作同时发起，按 [Go 与 PostgreSQL 实验说明](../labs/stack/orderlife/README.md)运行。
