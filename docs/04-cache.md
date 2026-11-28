# 04 · Redis 缓存

商品查询走 Cache-Aside。Go 先读取 Redis 的 `product:1`，未命中时查 PostgreSQL，把结果缓存 20 秒。下单事务提交后删除对应键，下一次查询重新填充。下单扣库存直接执行数据库中的条件更新。

```mermaid
flowchart LR
    GET["商品 GET"] --> Redis
    Redis -->|命中| Response["返回商品"]
    Redis -->|未命中或 Redis 故障| PG["PostgreSQL"]
    PG -->|成功时尝试回填| Redis
    PG --> Response
    POST["下单 POST"] -->|提交库存和订单| PG
    POST -->|提交后尝试删除商品键| Redis
```

## 用请求 ID 验证四次读取

从项目根目录启动 Day 29 使用的独立练习栈，再运行脚本。API、PostgreSQL 和 Redis 就够完成这节课。脚本会删除、短暂改写练习栈的 `product:1` 缓存键，四次 HTTP 请求都只查询商品。单独运行这组步骤，便于把每次缓存变化与发起它的操作配对。

```bash
bash scripts/practice-stack.sh up -d --build --wait api
python3 scripts/trace-cache-reads.py
```

先预测下表第三行的 HTTP 状态，再运行。每次输出都包含响应状态、实际库存，以及 API 日志里带相同请求 ID 的一行。库存取决于自己的练习数据。

| 次序 | 请求发出前的状态 | 预期日志 | 商品数据来自哪里 |
| --- | --- | --- | --- |
| 1 | 刚删除商品缓存键 | MISS | 从 PostgreSQL 读取并回填 |
| 2 | 上次查询已回填 | HIT | Redis 中的商品 JSON |
| 3 | 脚本把缓存值改成临时的无效 JSON | BYPASS | 跳过无法解析的值，读库后用有效 JSON 覆盖 |
| 4 | 上次查询已修复缓存 | HIT | Redis 中重新填入的商品 JSON |

数据库可用时，四次请求都应得到 200。第三次说明 Redis 能连接也可能发生 BYPASS。第四次的 HIT 可以用来验证回填是否成功。若提示连接失败，先用 `bash scripts/practice-stack.sh ps` 查看这三个服务的状态。若路径与预测不同，查看脚本打印的请求 ID 和日志，检查是否有其他请求在同一时间读写商品 1。[带学习注释的脚本](../scripts/trace-cache-reads.py)

## 库存为零与库存字段缺失

**先预测。** 假设商品 1 在 PostgreSQL 还有 5 件。Redis 里以下三个对象都含 `"id":1` 和 `"name":"Notebook"`，只改变库存字段。先写下每次读取是 HIT 还是 BYPASS，再写下页面会显示几件。

| 缓存中的库存字段 | Go 解码到 `*int` 后 | 这次商品查询的结果 |
| --- | --- | --- |
| `"stock":0` | 指针指向整数 0 | HIT，页面显示缓存中的 0；数据库已变化时，这个值可能暂时落后 |
| 省略 `stock` | `nil` | BYPASS，从库中取得 5，并尝试回填 |
| `"stock":null` | `nil` | BYPASS，同样回源 |

从仓库根目录运行这三个解码用例。需要 Go 1.26+，无须启动容器。

```bash
(cd labs/stack && go test -count=1 -v . -run '^TestDecodeCachedProduct$/(sold_out|missing_stock|null_stock)$')
```

在 [Go 解码函数](../labs/stack/store.go) 中，先判断指针是否为空，再用 `*entry.Stock` 取出库存。如果改用普通 `int`，解码到新结构体时，字段缺失和显式传 0 都可能得到 0。回看 [Java 的库存查询](../java/src/main/java/study/Catalog.java)，找出它怎样区分售罄和没有该商品。两段代码分别检查的是字段和商品键，思路都是先确认数据存在，再解释它的数值。[Go 表格测试](../labs/stack/store_cache_test.go)

**隔天追问。** 读到了结构完整的缓存，能证明它与数据库此刻的库存相同吗？画一次订单提交和缓存删除之间的读取，再解释为什么真正扣库存仍要使用数据库条件更新。

## 手动观察键的有效期

```bash
bash scripts/practice-stack.sh exec redis redis-cli DEL product:1
curl http://127.0.0.1:18082/products/1
curl http://127.0.0.1:18082/products/1
bash scripts/practice-stack.sh logs --tail=10 api
bash scripts/practice-stack.sh exec redis redis-cli TTL product:1
```

第一次是 `cache MISS`，第二次是 `cache HIT`。TTL 倒数到过期后，再读一次会重新发生 MISS。Redis 返回 `-2` 表示键已不存在。

## 让缓存失效和停机

先确认商品 1 至少还有一件库存。下面的写入练习会消耗一件，重复发送同一笔订单时保留原键。先读取商品填充缓存，再用新键下一笔订单。立即查缓存键，应看到键已失效。下一次商品读取看到扣减后的库存。

```bash
lesson_key="cache-lesson-$(python3 -c 'import uuid; print(uuid.uuid4().hex)')"
curl -fsS http://127.0.0.1:18082/products/1
curl -i http://127.0.0.1:18082/orders \
  -H 'Content-Type: application/json' \
  -H "Idempotency-Key: $lesson_key" \
  -d '{"productId":1,"quantity":1}'
bash scripts/practice-stack.sh exec redis redis-cli TTL product:1
curl http://127.0.0.1:18082/products/1
bash scripts/practice-stack.sh stop redis
curl http://127.0.0.1:18082/products/1
bash scripts/practice-stack.sh logs --tail=10 api
bash scripts/practice-stack.sh start redis
```

Redis 停止期间会看到 `cache BYPASS`，数据库可用时商品查询仍能成功。删除失败或旧查询在删除后回填，都会让展示库存暂时落后。副本读取、一致性要求和并发程度会影响失效策略。 [Redis Cache-Aside](https://redis.io/docs/latest/develop/use-cases/cache-aside/)

### 练习

把 [实现](../labs/stack/store.go) 中的 TTL 改为 5 秒，重建 API，观察 MISS 是否变多。继续推演三种场景：大量不存在的商品查询造成穿透，单个热门键过期造成击穿，很多键一起过期造成雪崩。分别考虑短期缓存空结果、合并回源请求、给 TTL 加抖动。当前找不到商品时直接回源，适合用日志观察穿透。

[第 11 章](11-cache-reliability.md) 会复现限流计数，并用 Go 和 Java 重放写后删缓存仍然读到旧值的具体时序。
