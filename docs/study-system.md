# Go × Java 后端学习系统

打开[图解教材](https://wohaidingdezhu.github.io/study-go/)，从文具店的库存查询开始。图下的按钮可以切换步骤或场景，箭头表示消息的方向。随时回看上一步，观察每个角色手里的数据。阅读不自动打分或保存练习记录。

准备动手后，进入 [Agent 今日学习](https://wohaidingdezhu.github.io/study-go/#/today)。从[首周计划](agent-first-week.md)开始，或打开[逐日视频与练习](agent-video-guide.md)。本机用 `python3 scripts/study.py today --agent` 查看下一节 Agent 课，提醒的复习卡仍覆盖全部课程。

后端路线另有 [Day 1–Day 56 学习计划](day-by-day-study-plan.md)。两个计划各自编号。工作台按任务保存验收证据，可根据计划末尾的任务对照表记录完成。

## 每天打开 Agent 工作台

1. **先看过程。** 前三天依次演示工具调用、检索上限和回答依据。直接看例子和结果，点「继续看」可进入下一课。
2. **对照项目。** 在每节课的开头点「读相关章节」，看完图解后点「返回原练习」继续。
3. **按需记录。** 亲自试过并愿意复习时，保存自己的观察。工作台根据练习记录推荐下一课。看图和展开课前回忆都不改变复习日期。

### 闭卷复习时怎样给自己评分

每张 Agent 卡都有两到三个自查要点。先独立回答，点「揭晓要点」后，只勾选自己刚才已经说出的内容。可以用自己的话说，想看完整示例再展开「看完整参考回答」。勾选可以跳过，不会提交评分。

- **独立答全**适用于没看提示就说清所有关键点。连续答全时，复习间隔依次为 1、3、7、14、30 天，之后保持 30 天。
- **需要再练**适用于卡住、漏答、看过提示才想起。系统会安排明天复习，今天还能按提示再做一次。重答时对比第一次和这次的回答，确认自己补上了哪一步。
- **下次什么时候练**在本课复习结束后看日期和张数。首页完成当天 Agent 复习后会合计最近一天的 Agent 卡片，「全部复习卡片」包含后端题。即使今天刚保存第一份笔记，也可以马上复习，首次评分后才开始按间隔安排。

## React 工作台

「后端基础」提供 25 章图解。最后一章的[专题阅读指南](topic-guide.md)按 AI Agent、订单代码、登录与权限、Java、Go、数据库与后端架构分组，每一组都可以单独打开。看 [Go 赋值](https://wohaidingdezhu.github.io/study-go/#/basics/go)时，先算右边，再写回左边。想先学 Java，可以直接读 [Java 的第一个程序](https://wohaidingdezhu.github.io/study-go/#/basics/java)。两门语言都从库存变化讲到 HTTP，页内切换语言可以保留当前小节。第一次学数据库，从 [SQL 入门](https://wohaidingdezhu.github.io/study-go/#/basics/sql-start)看懂行和列，再看查询结果。看 [SQL 关联](https://wohaidingdezhu.github.io/study-go/#/basics/sql)时，沿箭头从订单表的商品号找到商品。看 [微服务](https://wohaidingdezhu.github.io/study-go/#/basics/microservices)时，切换两种部署方式，观察虚线边界。

点「查名词」可以只看当前章节的词，也可以搜索完整词典。想快速回看其他例子，打开[概念速览](https://wohaidingdezhu.github.io/study-go/#/concepts)。自测默认收起，已有标记和阅读位置保留在当前浏览器。

静态工作台将练习记录和复习日期保存在当前浏览器。「Agent 实验」里的构建回放可逐步比较不同版本的工具请求、检索结果和门禁判断。实时提交 Agent 任务和共享命令行 SQLite 进度使用本机模式。 [GitHub Pages](https://wohaidingdezhu.github.io/study-go/) · [构建回放说明](../labs/agent-runtime/README.md#逐步查看构建回放)

### 提交后发布

1. **提交。** 在已启用自动推送的仓库里，向 `main` 执行 `git commit` 会自动推送到 `origin/main`，触发一次发布。练习分支的提交留在本地。
2. **并行检查。** GitHub 同时启动三项工作：检查 Go 订单接口与并发、检查 Java 订单与通知、检查进阶实验和网页并构建网站。任一项失败都会阻止这次部署。在运行记录中点开红色步骤，就能看到失败的命令和输出。
3. **发布。** 三项全部通过后，GitHub Pages 上线这一提交的网页和课程资料。
4. **确认。** CI 打开公网首页，核对页面中的版本号与本次提交一致。运行摘要出现「已上线」和提交号，就可以打开网站学习。[查看发布进度](https://github.com/wohaidingdezhu/study-go/actions/workflows/pages.yml)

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

- **今日学习**按天展示 Agent 课程。想从后端开始时，先进入「后端基础」跟图查一次库存。「全部课程」可以展开各阶段并打开讲义。
- **练习记录**与命令行共用 `.study/progress.sqlite3`。浏览器保存后，`python3 scripts/study.py today` 能看到同一份进度。
- **间隔复习**先显示题目，点「揭晓要点」后自行评分。选「需要再练」会打开刚才那一题的纠错页。可以在新标签页重做原练习，再回来点「收起提示，重新回答」，口述或写下这次的判断，对照参考要点。当场重答只用于自测，下次复习日期由正式评分决定。当天的卡片评完后，复习页会列出下一次到期日期和当天的张数。首次使用时，这里提供第一课的入口。
- **Agent 实验**连接本机 `18084` 的 Go 服务。运行概览显示排队、租约和完成耗时，任务详情可取消、重试和查看证据。启用方式见 [Agent 启动说明](../labs/agent-runtime/README.md#运行和查看)。

改 React 源码后重新运行构建并刷新浏览器。若端口冲突，改用 `npm --prefix web start -- --port 4174`，页面地址也随之改为 4174。若 Agent 连接失败，可以先查看容器状态，再从页面重试连接。日常的任务和复习在网页服务启动后即可使用。

课程给已完成的练习新增复习题后，打开工作台或在命令行运行 `today`、`review`，新题会自动加入当天队列。已有题目的复习日期和评分会保留，尚未记录证据的练习在完成后加入对应卡片。

## 每次怎么练

### 用两份草稿理解乐观并发控制

在「我的记录」里写到一半，可以先打开讲义或示例源码。「返回练习」会带你回到原课程。「今日学习」也会列出当前标签页待续写的记录，点课程名即可继续输入。草稿会随当前标签页暂存，正式保存练习记录后，对应题目才进入复习队列。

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

同一阶段也可以进入 [AI Agent 合并路线](agent-app-roadmap.md)，先用 `practice agent-loop` 看工具循环，再用 `agent-context` 比较检索与上下文，用 `agent-evaluation` 核对回答依据。前三课用浏览器就能完成。第 8 天的 `agent-tool-policy` 另有工具权限实验。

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
