# AI Agent 与 Go × Java 后端学习项目

**[打开 Go 代码课](https://wohaidingdezhu.github.io/study-go/)** · **[从零读后端基础](https://wohaidingdezhu.github.io/study-go/#/basics/overview)** · [继续读教材](https://wohaidingdezhu.github.io/study-go/#/basics) · [进入练习工作台](https://wohaidingdezhu.github.io/study-go/#/today)

**第一次写 Go**　打开[第 3 课 · 变量与赋值](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p03)，看代码旁的中文注释。点下方的「5 − 2」，看第 7 行怎样扣库存。再切换「只买 1 本」，观察高亮行和输出的变化。下载原例后，在下载目录执行 `go run lesson03.go`。首页会接着上次的 Go 代码课，教材有单独的阅读记录。

**第一次读后端教材**　先读第一节，看看商品页面上的“还剩 5 本”是怎么来的。图里有三个角色。点「问库存」「找记录」「读到 5」「显示结果」，跟着箭头看数字怎么回到页面。图下有两三个关键词，点开词条看例子。读到中途可以用「查名词」，读完点「下一章」。阅读不需要答题、装软件或填写密钥，浏览器会记住章节。

这套入门读物有 25 章，沿同一家文具店讲解。可以顺着读，也可以直接看 [Go 变量和赋值](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=start)、[Java 第一段程序](https://wohaidingdezhu.github.io/study-go/#/basics/java)、[数据库](https://wohaidingdezhu.github.io/study-go/#/basics/storage)、[微服务](https://wohaidingdezhu.github.io/study-go/#/basics/microservices)、[分布式](https://wohaidingdezhu.github.io/study-go/#/basics/distributed) 和 [模型与 Agent](https://wohaidingdezhu.github.io/study-go/#/basics/model)。下面的实操课程单独编号，阅读不会改变练习记录和复习日期。

**跟 B 站学 Go**　打开[34 集视频跟学](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p01)。按枫枫讲Go语言《8小时带你快速入门Go语言》的分集顺序，每集都有原创图解、中文注释和可运行示例。试试[第 13 集 · 改一处，看结果](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p13&case=change)，比较接住和忽略函数返回值的差别。[阶段路线与运行说明](go/cmd/go-course/README.md)

**想先学 AI Agent**　读完[模型和上下文](https://wohaidingdezhu.github.io/study-go/#/basics/model)，打开侧栏里的[专题图解](https://wohaidingdezhu.github.io/study-go/#/basics/advanced)。先读「模型调用」和「工具调用与授权」。接着在[人工确认实验](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=agent-approval)里试试付款后再同意取消，比较用户决定和实际执行结果。再用 [MCP 工具回放](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=mcp)对比 2 号和 999 号。看懂工具回复以后，再看对应的代码。[专题阅读顺序与本机实验](docs/topic-guide.md)

**想亲手做 AI 全栈应用**　从[文具店助手第一课](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=shop-model)开始。按五节图解学模型接入、流式回答、只读工具、手册检索和评估交付。[本机运行指南](go/cmd/ai-shop/README.md)提供 Go 演示和可选的本机模型配置。

**取消订单时发生了什么**　打开[订单状态实验](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-state)，点两次「本人取消」，再从头试「回补失败」。网页直接运行 SQLite。读完[事务图解](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-transaction)，可以在本机运行 [Go 和 PostgreSQL 并发实验](labs/stack/orderlife/README.md)。

## 先看图，想动手时再练

**第一次学编程**　选 [Java 入门](https://wohaidingdezhu.github.io/study-go/#/basics/java) 或 [Go 入门](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=start)，两条路线各有 9 步，先学一门就能跟上。读图时点「对照」可以切到另一门语言的同一个例子。第 7 步试试在[按编号查找](https://wohaidingdezhu.github.io/study-go/#/basics/java?at=lookup)中切换 2 和 999。第 9 步再读订单服务，跟着商品号看 HTTP 响应。

**第一次读完整后端代码**　打开[一笔订单的后端代码](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=layers)，看看买两本笔记本经过哪些函数。对照[七次请求回放](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=order-flow)，分清一次购买、重复请求和库存不足。[Go 与 Java 源码阅读顺序](docs/order-architecture.md)

**第一次做前后端联调**　打开[登录与查单图解](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=login)，用同一笔订单看懂 Cookie、Session、权限、JWT 与跨域。网页上能直接切换身份。[真实浏览器实验与工具选择表](labs/access/README.md)只用 Go 和浏览器。

**第一次学数据库**　打开 [SQL 入门图解](https://wohaidingdezhu.github.io/study-go/#/basics/sql-start)。今天只看前三步就够了。先点「看一行」「看一列」「看一格」，再看如何读出名称和库存。到[按编号找一行](https://wohaidingdezhu.github.io/study-go/#/basics/sql-start?at=where)时，从 2 号切到 999 号，对照“有一行，库存为 0”和“没有数据行”。浏览器会执行 SQL，每次使用新的临时 SQLite 库。读到哪一步可以下次接着看。

**只有 5 分钟**　打开[智能体图解](https://wohaidingdezhu.github.io/study-go/#/basics/agent-intro)，从左到右看模型提出请求、程序检查并执行，再从右到左看工具交回数字、模型组织回答。可以反复切换步骤。

**第一次有 15 分钟**　打开[商店助手演示](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-loop)，无需安装软件、注册模型账户或填写密钥。

1. 点「看模型提出的请求」，找到工具名和要查的问题。
2. 点「让执行器检查权限并查手册」，找到手册编号 `cache-fallback` 和查询所需的条件。
3. 点「查看本次答复」，再换成“如何烤面包？”。第二次工具正常完成了查询，但没找到资料。
4. 点「继续看」，对照[资料怎样进入模型](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-context)和[手册能支持哪些回答](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-evaluation)。前三天的演示可以连续观看。

**学习进度**　公网版把笔记和复习日期保存在当前浏览器。换设备或清除网站数据可能看不到原记录。本机工作台和命令行共用本机数据库，两边进度独立。只观看视频或打开讲义不会完成当天练习。

## Agent 18 天路线

[配套视频与自测](docs/agent-video-guide.md)按天选看。第 1 天有中文讲解，后续包含中英文视频。课内可展开「配套视频与自测」。下表的天数仅适用于 Agent 路线。

| 学习日 | 从这里开始 | 动手需要什么 | 做完能解释什么 |
| --- | --- | --- | --- |
| 1～3 | [工具调用、检索与证据](docs/agent-first-week.md) | 浏览器 | 为什么查到了资料，回答仍可能有错 |
| 4～5 | [写库存工具](labs/stack/cmd/agent-stock-lab/README.md) · [补一份手册](docs/agent-first-week.md#day-5-操作步骤) | [第 4 天看库存回放](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-stock-tool) · [第 5 天调检索关键词](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-runbook-edit)，写代码用 Go 1.26+ | 库存为零和商品不存在怎样区分，新增资料是否真的生效 |
| 6～7 | [恢复任务、发布和回滚](docs/agent-first-week.md#day-6-和-day-7-怎样验收) | [第 6 天模拟接手](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-runtime) · [第 7 天模拟回滚](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-release)，本机验证用 Docker Compose 和 Python 3 | 中断后谁能接手，回滚后旧任务使用哪个版本 |
| 8～10 | [权限、上下文和模型接入准备](docs/agent-app-roadmap.md#首周之后的三次练习) | 浏览器，运行工具测试用 Go | 工具被拒和工具报错差在哪里，下一轮要保留什么 |
| 11～14 | [用 Go 接通模拟模型接口](docs/agent-http-lab.md) | 浏览器看回放，改代码用 Go | 一次查询为什么会发出两轮模型请求，怎样写测试 |
| 15～16 | [独立排错](docs/agent-diagnosis.md) · [给工具结果配对](docs/agent-call-id.md) | 浏览器，Go 实验选做 | 同一个工具被调用两次，结果乱序回来怎么办 |
| 17～18 | [检查回复格式](docs/agent-reply.md) · [定位超时](docs/agent-timeout.md) | 浏览器，Go 实验选做 | 收到 HTTP 200 后，为什么仍可能读不完正文或无法执行 |

**实验范围**　网页用固定样例练判断。Go 实验会真实调用本机函数或临时 HTTP 服务，模型决策由固定规则生成。Docker 实验会把任务和执行记录写入 PostgreSQL。文具店助手可单独接入本机 Ollama。检查真实回答时参考[真实模型验收单](docs/agent-app-roadmap.md#真实模型接入的验收单)。

## 在本机练习

只用网页可以跳过这节。首次获取代码需要 Git，已有仓库直接进入项目根目录即可。下文命令适用于 macOS、Linux 或 WSL，除特别注明，均从能看到 `docs`、`web`、`labs` 的目录运行。

```bash
git clone https://github.com/wohaidingdezhu/study-go.git
cd study-go
```

### 用 Go 跑第一次工具调用

安装 Go 1.26+ 后运行。第一次可能需要联网下载模块，无需先启动工作台和 Docker。

```bash
(cd labs/stack && go run ./cmd/agent-runtime trace ops-runbook-v1 'Redis 下线后商品查询怎么办？')
```

找到 `tool_requested → tool_completed → run_completed` 三个事件，再找回答引用的 `cache-fallback`。把问题换成“如何烤面包？”重跑，检查引用有什么变化。[Go 实验目录与命令](labs/stack/README.md)

### 启动本机学习工作台

需要 Node.js 18+、npm 和 Python 3.9+。只需首次安装或依赖变化时执行 `npm ci`。修改 React 源码后重新构建。

```bash
bash scripts/study-doctor.sh --profile web
npm --prefix web ci
npm --prefix web run build
npm --prefix web start
```

看到启动地址后，保持终端运行，打开 [本机工作台](http://127.0.0.1:4173/)。按 Ctrl+C 停止。端口占用和进度说明见[工作台手册](docs/study-system.md#启动本机工作台)。要修改界面或检查上线结果，可看[前端目录说明](https://github.com/wohaidingdezhu/study-go/blob/main/web/README.md)和[发布流程](docs/study-system.md#提交后发布)。只有需要在本机「Agent 实验」提交持久化任务时才需要另启 [Agent Runtime](labs/agent-runtime/README.md#运行和查看)。

### 从终端接着学

用命令行记录进度只需要 Python 3.9+。另开终端进入仓库根目录，每次按需执行一条。

| 我想做什么 | 命令 |
| --- | --- |
| 查看下一节 Agent 课 | `python3 scripts/study.py today --agent` |
| 从后端基础开始查看全部任务中的下一项 | `python3 scripts/study.py today` |
| 看第一课的练习与验收目标 | `python3 scripts/study.py practice agent-loop` |
| 做完第一课后输入自己的观察 | `python3 scripts/study.py done agent-loop` |
| 闭卷复习到期卡片 | `python3 scripts/study.py review` |

本机练习记录保存在 `.study/progress.sqlite3`。使用 `--agent` 只改变推荐的练习，复习提醒仍包含所有课程。

## 项目与课程

| 你现在需要什么 | 建议入口 |
| --- | --- |
| 从零理解后端 | [浏览器里查一件商品](https://wohaidingdezhu.github.io/study-go/#/tasks/read-product) · [一笔订单的完整链路](docs/backend-zero-to-one.md) · [后端基础讲义](docs/backend-first-lesson.md) |
| 按时间规划 | [12 周总路线与概念讲义](docs/twelve-week-roadmap.md)看阶段目标，[56 日后端练习手册](docs/day-by-day-study-plan.md#每天怎么执行)查每日命令。两份计划各自编号，按主题选用 |
| 写 Go 和 Java | [Go 入门](go/README.md) · [Java 入门](java/README.md) · [代码知识对照](docs/code-foundations.md) · [双语言练习](exercises/README.md) |
| 做实战 | [双语言 HTTP 契约测试](docs/08-tests.md#自动验证-http-契约) · [等待与取消](docs/concurrency-and-cancellation.md) · [Electron 商品查询](labs/electron-orders/README.md) |
| 扩展 Agent | [与后端合并学习](docs/agent-app-roadmap.md) · [任务恢复与发布](labs/agent-runtime/README.md) · [Agent Infra](docs/agent-infra-roadmap.md) |
| 验证掌握程度 | [后端练习与自测](docs/study-workbook.md) · [四次独立验收](docs/day-by-day-study-plan.md#学完能独立做什么) · [项目模拟面试](docs/interview-practice.md) |
| 对照岗位和开源项目 | [后端能力地图](docs/backend-job-roadmap.md) · [Go 路线](docs/go-roadmap.md) · [GitHub 项目参考](docs/github-study-references.md) |

### 后端实操 18 章

这里的序号是后端章节号。初学先读第 01、02 章，跑通商品接口后可先做第 08、09 章。到第 03 章再准备 Docker。已经见过商品 JSON，可以直接做[读取练习](docs/02-http.md#先读懂浏览器里的-json)。

| 顺序 | 学习内容 | 可以做什么 |
| --- | --- | --- |
| 01 | [Java / Go 语法对照](docs/01-languages.md) | 对照接口、错误处理、集合复制、字符串长度和并发 |
| 02 | [HTTP 后端服务](docs/02-http.md) | 跑起同接口的两套实现，比较路由、校验、状态码和幂等 |
| 03 | [PostgreSQL](docs/03-database.md) | 看表、约束、索引和事务，验证并发下单不会超卖 |
| 04 | [Redis 缓存](docs/04-cache.md) | 观察命中、未命中、过期、写后失效和 Redis 停机回源 |
| 05 | [RabbitMQ 消息队列](docs/05-messaging.md) | 暂停消费者、重放消息，观察确认、重投、去重和死信 |
| 06 | [微服务与分布式](docs/06-distributed.md) | 实验局部故障、重试与最终一致性，理解何时需要 Saga |
| 07 | [跟踪一笔订单](docs/07-trace-an-order.md) | 从 HTTP 响应查到订单、outbox 事件和 Java 消费结果 |
| 08 | [给订单规则写自动测试](docs/08-tests.md) | 用 Java 和 Go 检查重试、错误结果和库存变化，可在第 02 章后练 |
| 09 | [Go 服务的超时、取消与重试](docs/09-service-reliability.md) | 模拟下游 503 和超时，观察同一请求预算 |
| 10 | [数据库查询计划、分页与锁](docs/10-sql-performance.md) | 用 5 万行验证索引、游标分页和锁等待，对照 MySQL |
| 11 | [缓存一致性、热点与 Redis 原子限流](docs/11-cache-reliability.md) | 推演并发回填旧值，跑 Lua 限流 |
| 12 | [消息投递语义、积压与 Kafka](docs/12-messaging-reliability.md) | 查不可路由的消息和积压，比较队列与分区日志 |
| 13 | [微服务边界、多实例与分布式故障](docs/13-microservices-in-practice.md) | 让两台 API 处理同一幂等键并推演支付补偿 |
| 14 | [Go 性能排查](docs/14-go-profiling.md) | 比较并发基准和锁竞争，实跑 pprof |
| 15 | [综合练习](docs/15-capstone.md) | 在独立环境验证通知恢复，再给订单历史加商品筛选 |
| 16 | [在真实 API 里翻两页订单](docs/16-order-history-api.md) | 比对 Go 内存、Java 内存和 PostgreSQL 的游标分页 |
| 17 | [用请求 ID 和探针排查服务](docs/17-observability-and-probes.md) | 按 ID 查日志，实测缓存和数据库故障 |
| 18 | [Spring Boot × MySQL 订单实战](labs/spring-orders/README.md) | 用同一组用例验证 Java 事务、并发幂等、回滚和探针 |

## 检查学习环境

从项目根目录执行 `bash scripts/study-doctor.sh`，检查基础课需要的 Go、Java 运行器、JDK 编译器、Maven、Python 和 curl。可以按当前阶段选择检查范围，失败项会显示所需版本。

| 当前准备做什么 | 环境检查命令 |
| --- | --- |
| 语法与内存 HTTP 服务 | `bash scripts/study-doctor.sh` |
| 本机 React 工作台 | `bash scripts/study-doctor.sh --profile web` |
| Electron 双语言商品查询 | `bash scripts/study-doctor.sh --profile electron` |
| 本机 Agent 轨迹与评估 | `bash scripts/study-doctor.sh --profile agent` |
| 订单容器实验 | `bash scripts/study-doctor.sh --docker` |
| Agent 容器实验与本机调试 | `bash scripts/study-doctor.sh --profile agent --docker` |

工作台检查 Node.js 18+、npm 和 Python 3.9+。Electron 还会检查后端基础环境、Node.js 22.12+ 和 npm。Agent 检查 Go 1.26+、Python 3.9+ 和 curl。`--docker` 增加 Compose 和引擎连接检查，也可以与其他阶段组合。运行 `--help` 可查看参数。

构建带 Agent 回放的静态工作台时，分别运行 `--profile web` 和 `--profile agent`，确认网页工具与回放生成工具都已准备好。

## 先跑一段语法对照

先在终端进入项目根目录，也就是能看到这份 README 的目录。用 `ls` 确认能看到 `go`、`java` 和 `docs`。

```bash
go version
java -version
```

语法练习需要 Go 1.22+ 和 JDK 21+。第 02 章启动 Java HTTP 服务时还会用到 Maven，它会在第一次运行时下载项目依赖。

如果 macOS 提示找不到 Java，可以用下面的命令安装 JDK 和 Maven。两条 `export` 让当前终端使用这份 JDK，另开终端时可再执行一次。 [Homebrew JDK 21](https://formulae.brew.sh/formula/openjdk@21) · [Homebrew Maven](https://formulae.brew.sh/formula/maven)

```bash
brew install openjdk@21 maven
export JAVA_HOME="$(brew --prefix openjdk@21)/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
java -version
mvn -version
```

回到项目根目录，运行两版购物车。

```bash
(cd go && go run ./cmd/basics)
java java/src/main/java/study/Basics.java
```

两边都会算出 `2700 cents`，然后演示查不到分类和商品数量不合法时各怎么写。

打开 [Go 的 basics](go/cmd/basics/main.go) 和 [Java 的 Basics](java/src/main/java/study/Basics.java)，按 `main → total → subtotal` 的顺序看。试着把第一件商品的数量从 2 改成 3，再运行，预期总额变成 `3900 cents`。

## 对比两个 HTTP 服务

分别在两个终端启动。两套服务各自保存内存库存，在 Go 里下单不会扣掉 Java 的库存。看到终端打印地址，就可以用另一个终端访问。服务会一直等新请求，按 Ctrl+C 可以结束它。

```bash
(cd go && go run ./cmd/orders)
```

```bash
mvn -q -f java/pom.xml compile exec:java -Dexec.mainClass=study.OrderServer
```

在第三个终端用 `curl` 向两个服务查询商品。首次应看到 JSON 中的 `"stock":5`。可以先跟着 [第 02 章](docs/02-http.md) 手动发一笔订单，再重启服务跑并发练习。并发练习需要 Python 3，会把两边库存都用完，每次从库存为 5 的新进程开始。

```bash
curl http://127.0.0.1:8080/products/1
curl http://127.0.0.1:8081/products/1
```

下面的并发测试会创建订单。只查商品时可以停在上一步。

```bash
python3 scripts/check-orders.py http://127.0.0.1:8080
python3 scripts/check-orders.py http://127.0.0.1:8081
```

## 启动进阶实验

Docker 引擎负责运行容器，Compose 根据一份 YAML 一次启动整组服务。Docker 镜像可以理解为启动容器所需的程序与运行环境，容器是镜像启动后运行的实例。Go 和 Java 进阶程序都在容器里编译。

```bash
docker version
docker compose version
```

看到 `docker version` 同时列出 Client 和 Server，说明命令行已连上引擎。使用 Colima 的 macOS 上，如果引擎停了，运行 `colima start` 再检查。 [Colima 文档](https://github.com/abiosoft/colima#usage)

```bash
docker compose -f labs/stack/compose.yaml up --build --wait
docker compose -f labs/stack/compose.yaml ps
curl --retry 10 --retry-connrefused --retry-delay 1 http://127.0.0.1:8082/products/1
```

`-f` 指定配置文件，`--build` 先构建本项目镜像，`--wait` 等服务启动并通过已配置的健康检查。Go API 的检查访问 `/readyz`。第一次还会下载镜像和依赖。首次启动时查询应返回 `{"id":1,"name":"Notebook","stock":5}`。 [Docker Compose up](https://docs.docker.com/reference/cli/docker/compose/up/)

进阶服务复用 Go 的 HTTP 层，把存储换成 PostgreSQL，并加入 Redis 和 RabbitMQ。Java 通知服务消费事件并写入独立的通知数据库。第 03–07、10–13、15–17 章都可以用这套栈练习。要从一套独立数据开始，用 [第 15 章](docs/15-capstone.md#启动独立练习环境) 的命令。

遇到请求失败时，可以先运行上面的 `ps` 看服务状态，再用下面的命令看最近 30 行日志。

```bash
docker compose -f labs/stack/compose.yaml logs --tail=30 api relay notifications
```

学完这次练习可以停掉容器。

```bash
docker compose -f labs/stack/compose.yaml down
```

停止后保留 PostgreSQL 和 RabbitMQ 的实验数据。**仅当确定可以删除这套实验的数据时**，执行 `docker compose -f labs/stack/compose.yaml down -v` 删除两个数据卷。要重新初始化，再运行上面的 `up` 命令。

## 后端代码入口

| 代码入口 | 对照重点 |
| --- | --- |
| [Go 语法与并发](go/cmd)、[Java 语法](java/src/main/java/study/Basics.java)、[Java 并发](java/src/main/java/study/Concurrency.java) | 同一任务的两种写法 |
| [Go HTTP 和内存存储](go/order)、[Java HTTP](java/src/main/java/study/OrderServer.java)、[Java 内存存储](java/src/main/java/study/MemoryStore.java) | 请求到达后怎么变成一次业务操作 |
| [Go 进阶服务](labs/stack)、[Java 通知服务](java/src/main/java/study/NotificationWorker.java) | 持久化、缓存、发布和消费 |
