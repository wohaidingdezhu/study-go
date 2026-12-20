# AI Agent 首周逐日计划

从 Day 1 开始，每个 Day 是一个学习日。当天时间不够，可以下次接着做。先回忆昨天的结果，再打开当天课程，完成后在课内保存一条自己的观察。首页会推荐最早还没有记录的那一天。首次安装 Go 或 Docker 可以单独用一次学习时间。

| 学习日与入口 | 环境 | 今天动手做什么 | 完成标志 |
| --- | --- | --- | --- |
| [Day 1 · 工具调用](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-loop) | 浏览器 | 让助手查缓存故障，再问如何烤面包。 | 能说出谁提出请求、谁执行查询，以及零条资料时该怎么答。 |
| [Day 2 · 检索与上下文](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-context) | 浏览器 | 同一个故障问题分别取两条、三条手册，再换无关问题。 | 找出新增的通知队列手册，指出它在 v1 的哪一步已经缺失。 |
| [Day 3 · 核对回答依据](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-evaluation) | 浏览器 | 用同一条手册判断三句答复。 | 能解释“一定失败”为什么与原文矛盾，以及“100 毫秒内完成”还缺什么证据。 |
| [Day 4 · 写库存工具](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-stock-tool) | 浏览器回放，本机 Go 1.26+ | 在网页切换 if 条件，对比 2 号和 999 号，再独立补全 lookupStock。 | 四个用例通过，能解释卖光的商品为什么仍有引用。 |
| [Day 5 · 扩充助手手册](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-runbook-edit) | 本机 Go 1.26+ | 按下方步骤新增一条打印机手册，比对修改前后的工具输出。 | 同一句问题从零条变成一条，无关问题仍返回零条。 |
| [Day 6 · 恢复中断的任务](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-runtime) | 本机 Docker Compose、Python 3 | 运行恢复实验，观察原来的 worker 停下后谁接手。worker 是后台执行任务的程序。 | 记下同一任务编号和恢复前后的租约代次，解释旧 worker 为什么不能再写结果。 |
| [Day 7 · 发布、回滚与复盘](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-release) | 本机 Docker Compose、Python 3 | 对照候选版本的评估、发布与回滚。合上讲义演示一个成功样本和一个失败样本。 | 能说明切换后新任务用哪个版本、旧任务为什么继续用原版本，并留下可复跑的证据。 |

## Day 5 操作步骤

在仓库根目录运行这条命令，先确认工具找不到相关资料，最终 citations 为空。首次运行可能需要下载 Go 模块。

```bash
(cd labs/stack && go run ./cmd/agent-runtime trace ops-runbook-v1 '蓝色标签打印机卡纸怎么办？')
```

在 [engine.go](../labs/stack/agentruntime/engine.go) 找到 runbooks，仿照已有条目在列表里追加下面一行。keywords 决定哪些输入能命中，Evidence 保存回答可以引用的编号和手册原文。

```go
{[]string{"蓝色标签打印机"}, Evidence{"label-printer", "蓝色标签打印机卡纸时，联系值班店员。"}},
```

再运行刚才的命令。先看 tool_completed 的 evidence，再看最终回答的 citations，两处都应该出现 label-printer。把问题改成“如何烤面包？”再跑一次，两处都应该是零条。在 Day 5 课程里记录三次输出。

## Day 6 和 Day 7 怎样验收

先运行 `docker info`，看到 Server 部分显示引擎信息，再运行 `docker compose version` 确认 Compose 可用。Mac 上如果用的是 Colima，提示无法连接时先执行 `colima start`，等它启动后重试。

从仓库根目录运行下面的命令。脚本启动隔离的本机实验环境，验证完成后会清理本次资源。Day 6 找到输出里的任务编号和租约代次；Day 7 可以用同一次输出，对照 check_releases 中的版本断言复盘。要亲自操作候选评估、发布和回滚，请按实验说明先启动运行环境，再执行发布命令。[运行与发布说明](../labs/agent-runtime/README.md) · [验收脚本](../labs/agent-runtime/check.py)

```bash
python3 labs/agent-runtime/check.py
```

**Day 6 读恢复和取消。** 找到 `pause` 一行，抄下任务号、旧代次、最终代次。任务号标识同一件工作，代次在每次领取一个步骤时递增，差值不能直接当作故障次数。旧 worker 即使算出了结果，数据库也只接受当前有效租约的提交。再看“取消任务”一行，记录最后事件的序号和拒绝旧提交的原因。如果工具换成发通知，接手后可能重跑尚未提交的步骤，通知服务需要按同一个业务键去重。[领取和提交条件](../labs/stack/agentruntime/store.go)

**Day 7 读版本变化。** 找到“候选”一行，选一个失败样本，说明它要求助手做什么。再对照“默认版本变更记录”和两行“回滚后执行”。实验先在 v1 接收任务甲，切到 v2 接收同一问题的任务乙，再回滚到 v1，两次接收用不同的幂等键。worker 最后才启动。用每个任务实际的版本和引用解释，为什么乙仍能找到通知队列手册。四项固定样本能检出已定义的退化；如果要保证新加的打印机手册始终可用，还需要为它增加一个样本。[四个样本的检查条件](../labs/stack/agentruntime/eval.go)

这周的助手使用固定规则模拟模型决策。完成首周后，首页会继续推荐第 8～10 天。也可以从[首周之后的三次练习](agent-app-roadmap.md#首周之后的三次练习)继续。需要补 Go、Java 或数据库基础时，可以按主题查[后端逐日手册](day-by-day-study-plan.md)，其 Day 编号属于后端路线。
