# 买两本，再取消一次

从[订单状态实验](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-state)开始。网页用 SQLite 执行下面的更新。Go 实验把相同的更新交给 PostgreSQL。两边各用一套独立数据，和原有的 HTTP 服务、个人数据库互不相通。

## 先顺着数字读

小林的用户编号是 101。他下单前有 5 本可售，订单 1 占了 2 本，实验从可售 3 本开始。

```text
待付款（3 本）
  ├─ 本人取消 ─→ 已取消（5 本）── 再次取消 ─→ 仍是 5 本
  ├─ 付款确认 ─→ 已付款（3 本）── 直接取消 ─→ 仍是 3 本
  └─ 回补失败 ─→ 回滚到待付款（3 本）── 可以重试
```

| 在网页上试一遍 | 观察什么 | 原因 |
| --- | --- | --- |
| [同一笔订单取消两次](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-state&case=cancel.cancel) | 展开 SQL，第二次命中 0 行 | 第一次已经离开待付款，第二次拿不到回补数量 |
| [助手先提议，另一人再尝试](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-state&case=suggest.other) | 一直是待付款 | 提议没有写入权，用户 202 也不满足订单归属条件 |
| [模拟写失败](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-state&case=fault) | 仍是待付款，点本人取消可以继续 | 第二步违反临时上限，第一步也撤销了 |

## 提议 7 和订单 1 是两件事

打开[助手确认实验](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=agent-approval)。提议 7 记录「取消订单 1」这次请求。用户可以同意或拒绝。订单 1 本身还可能在等待期间被付款。先看提议表上的两个字段，再看订单和库存。

| 操作 | 本人决定 decision | 是否执行 executed | 订单与库存 |
| --- | --- | --- | --- |
| [本人确认两次](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=agent-approval&case=approve.approve) | approved | 1 | 已取消，5 本，第二次没有再加 |
| [付款后同意](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=agent-approval&case=pay.approve) | approved | 0 | 已付款，3 本 |
| [拒绝建议](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=agent-approval&case=decline) | declined | 0 | 待付款，3 本 |
| [回补失败](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=agent-approval&case=fail) | waiting | 0 | 待付款，3 本，确认也回滚了 |

想对照 Go，打开 [approval.go](approval.go)。先看 [decide.sql](decide.sql) 如何按提议号和本人编号取得订单号，再看 [transition.go](transition.go) 如何检查订单是否还能取消，最后看 [executed.sql](executed.sql) 什么时候才会运行。三次写入使用同一个事务。实验从预存的提议开始，身份、模型建议和支付均为模拟输入。

## 在本机观察并发

准备 Go 1.26+ 和已运行的 Docker。在仓库根目录执行下面一条命令。首次可能需要下载 PostgreSQL 16 镜像和 Go 模块。

```bash
bash labs/stack/orderlife/check.sh
```

脚本启动临时容器，使用随机本机端口。结束时关闭临时容器。每组测试只操作自己创建的独立数据库命名空间。

- TestCancel 先尝试修改他人的订单和不存在的订单，然后本人取消两次，最后收到迟到的付款确认。库存最多回到 5。
- TestPaid 先确认付款，再尝试取消和重复付款，库存一直是 3 本。
- TestRollback 用约束规定货架最多 4 本。加到 5 触发真实的数据库错误，再读两张表应看到 pending 和 3。
- TestRace 同时放行两个操作。两次取消只能回补一次。付款和取消同时到达，允许 paid 和 3，或 cancelled 和 5。测试只检查最终结果和成功次数，不能保证每轮都发生锁等待。
- [TestApproval](approval_test.go) 还会核对提议表。观察先付款再确认时的 approved/0/paid/3，逐项对应本人同意、未执行、已付款和剩余 3 本。

看到五个测试组通过、末尾 PASS 和 ok 即可。只运行 go test 而没有设置专用数据库地址会跳过集成测试。看到 SKIP 请运行上面的脚本。Docker 无法连接时先执行 docker info 检查引擎，找不到脚本时确认当前目录有 labs 文件夹。

## 从代码往回找

1. [setup.sql](setup.sql) 只有一行商品和一行订单。找出订单里的 owner_id、product_id 和 quantity。
2. [change.sql](change.sql) 把订单号、主人和旧状态放进同一个 WHERE。只有改到的行才会通过 RETURNING 交出商品号与数量。
3. [restore.sql](restore.sql) 把原订单数量加回去。参数在新语句里从 $1 重新编号。
4. [transition.go](transition.go) 用同一个事务连接两条更新。付款只改状态，取消还要回补。对照[集成测试](transition_test.go)看最后两张表怎样验证。
5. 想知道两个请求同时写一行时数据库怎样处理，读[PostgreSQL 读已提交](https://www.postgresql.org/docs/16/transaction-iso.html#XACT-READ-COMMITTED)中关于 UPDATE 的说明。

这个实验没有给文具店助手开放写工具。身份和付款由测试输入模拟。真正接入前要在服务端验证身份、核对授权和用户确认，并验证付款通知。外部扣款和退款需要单独对账，数据库回滚只影响本次事务。
