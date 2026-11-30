# Day 18 · 两个数据库连接抢最后一件

Go 和 Java 的入门练习把“检查并扣减”放在同一把进程内的锁里。现在有两台订单服务，两位顾客各买一件，两笔订单用不同的幂等键。两台服务都连接同一个 PostgreSQL 主库。先在网页尝试甲提交和甲回滚两种结局，再用下方两个终端观察真实的等待。[打开最后一本笔记本练习](https://wohaidingdezhu.github.io/study-go/#/tasks/database)

**先预测。** A 已执行扣减但还没结束事务。B 也执行扣减，它会立即收到库存不足，还是先等待？如果此时 A 撤销购买，B 的结果会改变吗？

## 准备两件实验商品

需要 Docker 引擎。以下命令新开一个临时 PostgreSQL 16，数据放在内存中。它使用本地容器连接，不开放网络端口。先在终端 A 启动。

```bash
docker run --rm -d --name study-go-last-item-lab --network none \
  --tmpfs /var/lib/postgresql/data -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16
docker exec study-go-last-item-lab pg_isready -U postgres
```

启动初期如果显示 `no response`，稍后重跑第二条，直到看到 `accepting connections`。在终端 A 和 B 各运行下面这条命令，看到 `postgres=#` 后就可以输入 SQL。

```bash
docker exec -it study-go-last-item-lab psql -X -U postgres -P pager=off
```

只在 **A** 建表。每个商品有一件库存，两轮各用一个商品。

```sql
CREATE TABLE shelf (id integer PRIMARY KEY, stock integer NOT NULL CHECK (stock >= 0));
INSERT INTO shelf VALUES (1, 1), (2, 1);
```

只在 **B** 给连接起名，方便 A 查询谁在等待。

```sql
SET application_name = 'buyer_b';
```

## 第一轮，A 提交

**① 在 A 执行**，看到返回的库存为 0 后保留这个终端。此时的 0 是 A 自己事务里的值。

```sql
BEGIN ISOLATION LEVEL READ COMMITTED;
UPDATE shelf SET stock = stock - 1 WHERE id = 1 AND stock >= 1 RETURNING id, stock;
```

**② 在 B 执行同样两行 SQL**。B 的 UPDATE 暂时没有返回。回到 A，用下面的查询确认这次等待确实由 A 引起。

```sql
-- 查看 B 的阻塞者列表是否包含当前连接 A 的进程号。
SELECT pg_backend_pid() = ANY(pg_blocking_pids(pid)) AS b_waits_for_a
FROM pg_stat_activity WHERE application_name = 'buyer_b';
```

看到 `t` 后，在 **A** 执行 `COMMIT;`。再看 **B**：没有返回商品行，末尾是 `UPDATE 0`。这里的 0 表示本语句修改了零行。在 B 执行 `ROLLBACK;` 结束这笔未买到商品的事务。若没有观察到等待，检查 A 是否已提前提交、两个终端更新的商品编号是否一致。

## 第二轮，只把 A 的决定换成回滚

这次用库存同样为 1 的商品 2。**先在 A 执行以下两行，再在 B 执行相同的两行**。

```sql
BEGIN ISOLATION LEVEL READ COMMITTED;
UPDATE shelf SET stock = stock - 1 WHERE id = 2 AND stock >= 1 RETURNING id, stock;
```

回到 **A**，再查一次 `b_waits_for_a`，看到 `t` 后执行 `ROLLBACK;`。在 **B** 观察返回的商品 2、余量 0，以及末尾的 `UPDATE 1`。现在 B 可以执行 `COMMIT;`，再运行 `SELECT id, stock FROM shelf ORDER BY id;` 核对两轮结果。

| 商品 | A 的决定 | B 的扣减结果 | 最终库存 | 谁买到了 |
| --- | --- | --- | --- | --- |
| 1 | 提交 | 修改 0 行 | 0 | A |
| 2 | 回滚 | 修改 1 行并提交 | 0 | B |

这里用的是 Read Committed 隔离级别。两个事务更新同一行时，B 要等待 A 结束。A 提交后，B 在更新后的行上重新检查 `stock >= 1`，余量 0 使条件不成立。A 回滚时，之前的扣减被撤销，B 可以从 1 扣到 0。两轮最终库存相同，要判断谁买到，还需要看影响行数和最后是否提交。

## 回到订单接口

Go 用 `RowsAffected()` 读取影响行数。项目先插订单再扣库存，没扣到就返回错误并回滚，前面插入的订单也会撤销。Java 的 Spring / MySQL 版本从 `jdbc.update(...)` 拿到影响行数，确认商品存在但余量不足时返回 `409 out_of_stock`。可以逐行对照两个实现怎样将数据库结果变成接口行为。[Go 下单事务](../labs/stack/store.go) · [Java 下单事务](../labs/spring-orders/src/main/java/study/springorders/OrderService.java)

**隔天闭卷题。** 如果两台服务都先查到库存为 1，再各自执行 `SET stock = 0 WHERE id = 1`，两次更新都可能匹配。为什么即使最终库存没有变成负数，也可能向两位顾客都报告成功？写下缺失的判断，再对照今天执行的 SQL。

完成后在两个 psql 终端各输入 `\q`，回到 shell 执行 `docker stop study-go-last-item-lab`。该临时库随容器结束，下次可从头复现。

继续练习时，把故障往后移一步：已经扣掉最后一件，保存订单事件却失败。先预测货架余量，再对照回滚前后查询到的三项数字。[写事件失败的事务实验](03-database.md#扣完库存写事件失败了怎么办)
