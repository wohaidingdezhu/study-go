# 从文具店的一次库存查询读懂后端

打开[专题图解](https://wohaidingdezhu.github.io/study-go/#/basics/advanced)。平板和电脑在左侧「后端基础」下选「专题图解」，手机在教材顶部选。第一次学后端，先用[第一章](https://wohaidingdezhu.github.io/study-go/#/basics/overview)的四步图看清谁提问、谁查表、谁显示数字。

每次挑一个问题。先读标题下的解释，点图里的步骤，看箭头、数字和下方说明怎么变。再对照带注释的代码，用「定位到源码」看前后几行。看完从源码页顶部回到原小节。阅读位置保存在当前浏览器，不会替你完成练习。

## 先做一个 AI 全栈小项目

进入[文具店助手](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=shop-model)，沿五课读完一次模型请求、流式显示、库存工具、手册检索和项目验证。图下可以逐条回放事件。[本机指南](../go/cmd/ai-shop/README.md)说明怎样实际运行和检查模型。

## 先让助手查到可靠的数字

顾客说「再买两本笔记本够吗？」先弄清问题里的商品、数量和**此刻**的库存。知道店里卖笔记本，仍不足以判断现在能不能买。

| 顺序 | 观察什么 |
| --- | --- |
| 1 · [模型调用](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=model-call) | 应用把问题送给模型服务。模型可以先提出一次查询，工具返回后才有下一轮输入。 |
| 2 · [工具调用与授权](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=tool-call) | 找到“提出查询”和“真正执行”之间的检查。只允许查库存的助手不能替顾客下单。 |
| 3 · [写工具与人工确认](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=agent-approval) | 先确认取消。点「从头开始」，这次先付款，再确认。看清为什么小林两次都同意了，只有一次库存回到 5。 |
| 4 · [RAG](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=rag) | 手册能解释故障怎么排查。今天有几本，要去查库存。回答中引用的段落应当支持它的结论。 |
| 5 · [MCP](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=mcp) | 先看服务提供哪些工具，再看请求 13 查了哪个商品。切换 2 和 999，看回复为什么不同。 |
| 6 · [记忆](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=memory) | 可以按顾客保存回复偏好。昨天查到的 5 本不能保证今天还有 5 本。 |
| 7 · [中断与恢复](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=runtime) | 找到上次已经保存的步骤，再看旧执行器为什么不能覆盖新进度。涉及写操作时还要防重复。 |

网页使用固定示例，不调用付费模型。想在电脑上复现，先在终端进入仓库根目录。下面两条命令只用 Python 3 标准库。

```sh
python3 labs/agent-basics/stock_mcp.py --demo
python3 labs/agent-basics/memory.py
```

第一个程序展示本地只读 MCP 子集。先初始化，再发现工具、查商品。外层编号 13 把请求和回复配成一对，里面的商品号 2 查到 0 支铅笔。999 查不到记录，abc 在执行前被拒绝。去掉 `--demo` 后程序会等标准输入中的协议消息，按 Ctrl+C 退出。第二个程序使用临时 SQLite 文件。重连后甲仍希望简短回答，乙使用默认风格。演示结束后临时文件会清理。这两个小程序独立运行，未接入订单库或线上 Agent。

## 一笔订单的后端代码

先读[后端分层](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=layers)，再依次打开日志中间件、业务校验、存储接口、接口契约。每一节都能跳到 Go 和 Java 的对应源码。第一次阅读只找买 2 本时从 5 减到 3 的那一行。第二次打开[七次请求回放](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-flow)，对照第 5 步和第 6 步的两个 409。详见[订单架构与验证方式](order-architecture.md)。

接着读第六节[订单状态机](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-state)，点两次「本人取消」，再点「撤回一步」，对比两次更新命中了几行。第七节[事务回滚与并发](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-transaction)使用独立的 Go 与 PostgreSQL 实验，观察订单和库存如何一起恢复。

## 为什么登录成功后还看不到订单

读过[请求与响应](https://wohaidingdezhu.github.io/study-go/#/basics/http)就能打开[登录与查订单图解](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=login)。先看登录时怎样确认身份，再看下一次请求如何用会话找回这个身份。保持订单 101 不变，依次用小林、小周和店员三个身份查询。

继续看 JWT 的声明与过期时间。最后切换网页来源，观察跨域预检是否放行。准备联调时用[浏览器实验与工具表](../labs/access/README.md)对照真实请求。如果以后让 Agent 代顾客查单，工具也必须按已确认的用户身份和资源归属判断权限。

## 用 Java 理解谁可以改库存

从[封装](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=objects)开始，使用 JDK 21 运行 `java java/src/main/java/study/ShopRules.java`。原有 5 本，第一次买 2 本成功，第二次买 4 本失败，剩余 3 本。沿着 sell 找到阻止扣成负数的判断。

继续看继承、接口和多态。相同的 checkout 调用按实际规则返回 1200 分或 1100 分。购物车的三个编号 1、1、2 在列表中占三项，按编号去重剩两种。最后看 JVM 引用和 Spring Boot 如何把请求交给控制器。完整服务另见 [Spring 订单实验](../labs/spring-orders/README.md)。

## 用 Go 把商品号变成一次查询

从[指针](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=pointer)读到隐式接口。可以跳回 Java 对照 implements。再看 goroutine、channel 和 context 如何启动、交回结果、接收取消信号。以下示例使用 Go 1.22 或以上版本。

```sh
(cd go && go run ./cmd/language-lab)
(cd go && go run ./cmd/cancellation-lab -mode timeout)
```

第一条先看原库存从 5 保持不变到变成 4。第二条先看到 timeout，再看任务收尾完成。最后用 [Gin](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=gin) 对照路由与响应。这个独立模块需要 Go 1.26 或以上版本，首次运行需要联网下载依赖。

```sh
(cd labs/gin-stock && go test ./... && go run .)
```

终端保持运行，在本机浏览器打开 <http://127.0.0.1:8093/products/1>。最后一段改成 2、999、abc，依次观察库存 0、找不到商品、编号不合法。端口被占用时先确认是否已经启动过本示例，回到启动它的终端按 Ctrl+C 即可停止。

## 两位顾客同时下单

先用 [SQL 入门](https://wohaidingdezhu.github.io/study-go/#/basics/sql-start)看懂表、查询和回滚。再看[索引](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=index)怎样帮助翻页，按顺序读 MVCC、隔离级别与行锁。浏览器 SQL 练习使用 SQLite。下面的并发实验运行在独立的 PostgreSQL 16 临时容器中。

启动 Docker 后运行 `python3 labs/postgres/read-versions.py`。首次可能需要下载镜像。如果连接不到 Docker，先用 `docker info` 检查引擎是否正在运行。无需启动订单服务。

| 甲的隔离级别 | 第一次查询 | 乙把 5 改为 4 并提交后，甲在原事务里查 | 甲结束事务后再查 |
| --- | --- | --- | --- |
| 读已提交 | 5 | 4 | 4 |
| 可重复读 | 5 | 5 | 4 |

最后一本的例子里，甲已扣减但未提交，乙仍能读到 1。乙尝试立即取得写锁时失败。甲提交后乙再次尝试扣减，实际更新 0 行。读到库存和成功扣减之间隔着一次可能失败的写入。

## 从订单追到通知

从[微服务拆分](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=split)开始，先看下单、转发消息、保存通知分别由谁负责。再看事务性发件箱、缓存和队列。运行 `(cd go && go run ./cmd/cache-aside-lab)`，观察旧请求写缓存过晚时，第 21 秒页面仍显示 5，数据库已经是 4。

最后打开[订单全程演示](https://wohaidingdezhu.github.io/study-go/#/tasks/order-journey)。用订单号找到订单，再用事件号查通知。队列里等待的消息为 0 可能表示尚未发送，也可能表示已经取走。确认通知落库要看通知记录。
