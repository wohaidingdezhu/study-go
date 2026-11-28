# Go × Java 后端学习系统

在同一套订单系统里练接口实现、业务规则验证和故障定位。每次先预测结果，再执行一个小改动，用测试或观测反馈纠正。做完以后关掉源码，用自己的话说清原因，并在几天后从记忆重做。

每天的具体安排见 [Day 1–Day 56 学习计划](day-by-day-study-plan.md)。计划按学习日拆解操作，工作台按任务保存验收证据，达到验收时可根据计划末尾的任务对照表记录完成。

## React 工作台

主导航的「概念课」从文具店查库存讲起。每课读一张图、做一道判断题，答错可以看提示再试。目录里的勾表示这道题已经答对；只阅读或展开解释不会打勾。阅读位置和答题标记保存在当前浏览器，重新进入概念课会接着上次的位置。想先学数据库时，可直接打开[本机数据库概念课](http://127.0.0.1:4173/#/concepts/database)。

静态工作台将练习记录和复习日期保存在当前浏览器。「Agent 实验」里的构建回放可逐步比较不同版本的工具请求、检索结果和门禁判断。实时提交 Agent 任务和共享命令行 SQLite 进度使用本机模式。 [GitHub Pages](https://wohaidingdezhu.github.io/study-go/) · [构建回放说明](../labs/agent-runtime/README.md#逐步查看构建回放)

### 提交后发布

在启用了自动推送的本地仓库中，`git commit` 提交到 `main` 后会自动推送到 `origin/main`。GitHub 随后运行测试，通过后更新公开网站。其他分支可以照常做练习提交。[查看发布进度](https://github.com/wohaidingdezhu/study-go/actions/workflows/pages.yml)

新克隆如需相同行为，可以在项目根目录运行下面的命令（默认 Git hooks 目录）。如果已有自己的 `post-commit`，请将推送逻辑合并到现有脚本中。

```bash
install -m 755 scripts/hooks/post-commit "$(git rev-parse --git-path hooks)/post-commit"
```

### 启动本机工作台

从项目根目录运行，需要 Node.js 18+、npm 和 Python 3.9+。首次下载依赖后，页面可以在本机离线运行，打开 [学习工作台](http://127.0.0.1:4173)。

```bash
bash scripts/study-doctor.sh --profile web
npm --prefix web ci
npm --prefix web run build
npm --prefix web start
```

- **今日学习**从浏览器模拟查商品开始。先读懂一条回复，再学 Go 和 Java 怎样查库存。「全部课程」可以展开各阶段并打开讲义。
- **练习记录**与命令行共用 `.study/progress.sqlite3`。浏览器保存后，`python3 scripts/study.py today` 能看到同一份进度。
- **间隔复习**先显示题目，点「揭晓要点」后再自行评分。评分和下一次复习日期一起保存。
- **Agent 实验**连接本机 `18084` 的 Go 服务。运行概览显示排队、租约和完成耗时，任务详情可取消、重试和查看证据。启用方式见 [Agent 启动说明](../labs/agent-runtime/README.md#运行和查看)。

改 React 源码后重新运行构建并刷新浏览器。若端口冲突，改用 `npm --prefix web start -- --port 4174`，页面地址也随之改为 4174。若 Agent 连接失败，可以先查看容器状态，再从页面重试连接。日常的任务和复习在网页服务启动后即可使用。

课程给已完成的练习新增复习题后，打开工作台或在命令行运行 `today`、`review`，新题会自动加入当天队列。已有题目的复习日期和评分会保留，尚未记录证据的练习在完成后加入对应卡片。

## 每次怎么练

### 用两份草稿理解乐观并发控制

在同一个本机工作台开两个标签页 A、B，进入同一项练习。先在两页各写一句草稿，都先不保存。A 点保存后，预测 B 再点保存时会看到什么。已有学习记录时，可以选一项尚未记录的练习，或用 `npm --prefix web start -- --port 4174 --db /tmp/study-note-lesson.sqlite3` 启动独立的本机练习库。

| 时刻 | 实际发生什么 |
| --- | --- |
| 两页开始输入 | 各自记住打开笔记时的版本；从空白开始时版本是 0 |
| A 先保存 | 存储层核对版本，保存 A 的内容，版本变为 1 |
| B 尝试保存不同内容 | 页面保留 B 的草稿并显示 A 的新版。若页面已刷新到新版，会先提示对照；若提交时才发现冲突，本机接口返回 `409` |
| B 核对并合并 | 点“已对照，继续编辑草稿”，手工合并两句话后保存。这次基于版本 1 写入，变为版本 2 |

这就是**乐观并发控制**。编辑期间可以同时写草稿，提交时检查读到的版本是否仍有效。比较版本和写入必须在同一次受保护的操作里完成，否则两个请求可能同时通过检查。试着再保存完全相同的内容：本项目会返回已保存的版本，处理响应丢失后的原样重试。[本机存储实现](../scripts/study.py)

**闭卷题。** 笔记保存冲突和订单幂等键冲突都可以返回 `409`。前者为什么需要读新版并合并，后者为什么要核对是否仍是同一笔下单意图？

### 一次练习的三步

读代码遇到新概念时，可以从 [订单链路的概念与源码导航](07-trace-an-order.md#从概念找到源码) 开始。注释解释概念、当前用途和 Go / Java 对照，导航给出可以验证的现象。先读一小段，再合上源码预测一次输入或故障的结果，最后按章节运行验证并记录证据。

1. **5–10 分钟闭卷复习。** 先说出答案，再按回车对照。说错或漏关键点选 `0`，按提示完成一次纠错。
2. **15–25 分钟练一个弱点。** 先写预期，运行一条检查，然后改一处。做同一业务的第二种语言时，从接口契约出发重新写，最后再对照实现。
3. **5 分钟留下证据。** 保存 HTTP 状态码、测试结果或 SQL 行数，再写下为什么。下一次可以改输入或故障条件，检验能否迁移。

只有 15 分钟时，复习两三张，做一个最小实验。第一次练习看注释定位关键步骤，第二次闭卷只留题目和预期。复习答对后，从本次实际答题日顺延 `1、3、7、14、30` 天，答错则次日再来并重置间隔。这组天数是便于执行的默认值。主动提取和分散复习的研究支持这种练法，具体间隔需要根据保留目标和掌握情况调整。 [主动回忆实验](https://pubmed.ncbi.nlm.nih.gov/16507066/) · [间隔效应实验](https://doi.org/10.1111/j.1467-9280.2008.02209.x) · [刻意练习与反馈](https://doi.org/10.1098/rsos.190327)

## 第一次从商品接口开始

从仓库根目录执行。Python 3.9 或以上可运行学习工具，进度保存在本机 `.study/progress.sqlite3`，默认不会进入 Git。首次练习使用 Go 和 Java 的内存服务，无需 Docker。

```bash
bash scripts/study-doctor.sh
python3 scripts/study.py today
```

按 [README 的启动命令](../README.md#对比两个-http-服务) 在两个终端启动服务。第三个终端分别查存在和不存在的商品，先写下你预测的状态码。

```bash
curl -i http://127.0.0.1:8080/products/1
curl -i http://127.0.0.1:8081/products/1
curl -i http://127.0.0.1:8080/products/999
curl -i http://127.0.0.1:8081/products/999
```

按 [HTTP 项目步骤](02-http.md#亲手创建订单并重试) 完成正常下单和数量为 `0` 的请求。记下两种语言的结果、正常下单的 `Location`，以及从 HTTP 层如何找到存储方法。完成后用以下命令写入真实结果并开始首次闭卷复习。

```bash
python3 scripts/study.py done http
python3 scripts/study.py review
python3 scripts/study.py today
```

`practice` 可查看全部任务，`practice pagination` 可查看一项。`progress` 可以回看已经记录的证据。`review --limit 2` 最多做两张，退出时已评分的卡会保存。已经掌握的任务可以直接做验收并记录证据，系统会把对应卡片加入队列。

完成 HTTP 的第一轮对照后，可以做 [Electron × Go × Java 商品查询](../labs/electron-orders/README.md)。继续使用刚启动的两个服务，按请求 ID 追踪桌面 IPC 和后端 HTTP。用 `python3 scripts/study.py practice electron-ipc` 查看验收条件。

同一阶段也可以进入 [AI Agent 合并路线](agent-app-roadmap.md)，先用 `practice agent-loop` 看工具循环，再用 `agent-context` 比较检索与上下文，用 `agent-evaluation` 检查证据和权限。前三项使用确定性模型适配器，可以在 Go 依赖准备好后离线练习。

## 主线和实战验收

| 项目阶段 | 优先练什么 | 通过条件 |
| --- | --- | --- |
| 双语言订单 API | HTTP 契约、桌面 IPC、集合和缺失值、错误处理和测试 | 能跟踪一次查询、定位失败的边界，并用同一组用例验证 Go 和 Java 的幂等与库存检查 |
| 订单正确性 | 并发临界区、PostgreSQL 事务、约束和游标分页 | 能复现并发竞争，证明不超卖、事务失败会回滚、分页无重复 |
| 迁移到 Java 技术栈 | Spring MVC、JdbcTemplate、MySQL InnoDB | 同一套订单契约通过，强制写入失败时库存和幂等键一起回滚 |
| 一笔订单跨服务 | Redis 回源、Go outbox 发布、Java 消费去重、超时和探针 | 能暂停 Redis 或 Java 消费者，依据 HTTP、SQL 和日志解释恢复过程 |
| 独立交付一个变更 | 为订单列表加入商品筛选，并迁移到两种语言 | 能闭卷写出接口和测试，处理非法值、空页、混合数据和跨页，原链路通过回归 |
| Agent 应用与上下文 | 工具循环、结果回填、检索与评估 | 能用自选问题解释三步事件、v1/v2 的证据数量差异和工具越权被拒绝的位置，可从 HTTP 阶段穿插学习 |
| Agent Infra | 检查点、租约、取消、发布门禁和回滚 | 能复现 worker 崩溃接手、旧提交被拒绝，并根据评估发布和回滚 |

想检查自己能否独立写代码，可以做[购物车预检](../exercises/cart-check/README.md)，在本机从空函数开始。四次阶段验收各有一道变式和可交付的证据。[学完能独立做什么](day-by-day-study-plan.md#学完能独立做什么)

进到数据库、缓存或消息队列时，先启动 [独立练习栈](15-capstone.md#启动独立练习环境)。涉及下单、暂停服务和故障注入的命令都在这个栈执行。读章节示例时使用端口 `18082`，把对应的容器命令改用 `bash scripts/practice-stack.sh`。待填练习在修改前预期会有测试失败，这是反馈的起点。 [双语言练习](../exercises/README.md)

可以用 `python3 scripts/study.py practice spring-mysql` 进入 Java 技术栈练习。岗位能力和可复现的练法见 [Go × Java 招聘能力地图](backend-job-roadmap.md)。

遇到写不出来时，把题缩小到一个行为。比如出现重复扣库存，先写同键重放的测试，只观察订单 ID 和库存差值。再次练习时改成同键改参，检查错误码和库存都符合约定。综合任务之后，学习工具依次推荐 Agent 应用、任务恢复和版本发布练习。可以随时用 `practice agent-loop` 提前进入应用练习，用 `practice agent-runtime` 或 `practice agent-release` 查看运行时验收条件。 [AI Agent 合并路线](agent-app-roadmap.md) · [AI Agent Infra 岗位路线](agent-infra-roadmap.md) · [扩展练习](study-workbook.md)
