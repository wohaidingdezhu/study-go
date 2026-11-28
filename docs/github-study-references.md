# 从 GitHub 学习项目借鉴了什么

以 2026 年 11 月 16 日读取的 GitHub Star 数为快照。下面的仓库分别适合查语法、学测试、做双语练习和理解真实应用的测试结构。

| 项目 | Star | 值得借鉴的做法 | 本项目的改动 |
| --- | ---: | --- | --- |
| [Go by Example](https://github.com/mmcgrana/gobyexample) | 8,229 | 从带注释的短程序讲一个具体概念，方便运行和修改 | [练习入口](../exercises/README.md) 按库存和分页两个概念给出源文件、运行命令和预期 |
| [Learn Go with Tests](https://github.com/quii/learn-go-with-tests) | 23,964 | 用小测试练语法和设计，先看到失败，再逐步补实现 | 两题都带待完成函数和测试，先定位一条失败，再实现最小逻辑 |
| Exercism [Go](https://github.com/exercism/go) / [Java](https://github.com/exercism/java) | 1,197 / 839 | 不同语言沿用公共题目描述和标准用例 | 同一个订单规则可切换语言验证，显式比较 Go 返回值、Java 的 OptionalInt 和异常。 [公共题目规范](https://github.com/exercism/problem-specifications) |
| [Spring PetClinic](https://github.com/spring-projects/spring-petclinic) | 9,659 | 同一应用提供可运行的开发环境和数据库集成测试 | [综合练习](15-capstone.md) 增加跨服务检查，用订单 ID 和事件 ID 核对 API、PostgreSQL 和 Java 通知的结果 |

练习从一个能读完的函数起步，再接回订单 API。学习手册的第 2 次用库存题练 map，第 18 次先验证真实接口的分页，再为它扩展商品筛选。单函数通过只能说明那段规则成立，跨服务检查还可以观察数据库提交、消息发布和消费者写入。

## Go 与 Agent 的三处源码读点

2026 年 11 月 25 日按学习任务核对了以下上游材料。每次只读一个函数或一组类型，再回本地跑一个实验。

| 学习问题 | 在 GitHub 里定位 | 在订单项目里验证 |
| --- | --- | --- |
| 怎样在测试里观察一个依赖？ | 看输出参数怎样抽成 `io.Writer`，再由测试传入缓冲区。[依赖注入章节](https://github.com/quii/learn-go-with-tests/blob/main/dependency-injection.md) | Day 10 用 Recorder 取得真实 Handler 的响应，Day 46 用工具替身记录调用次数。[Go 路线](go-roadmap.md#从-go-接口走到-agent-工具) |
| 谁决定调用工具或结束？ | 看 `AgentConfig` 的模型、工具配置和模型节点后的分支。[Eino ReAct](https://github.com/cloudwego/eino/blob/main/flow/agent/react/react.go) | Day 13 读事件，Day 46 验证有调用请求但实际执行 0 次的情形。[工具替身实验](agent-app-roadmap.md#用-go-工具替身验证执行边界) |
| 任务重试从哪里继续？ | 看批处理 activity 如何记录并取回心跳进度。[Temporal 示例](https://github.com/temporalio/samples-go/blob/main/retryactivity/retry_activity_workflow.go) | Day 51 从 PostgreSQL 检查点观察接手，区分已计算与已提交的步骤。[运行时实验](../labs/agent-runtime/README.md) |
