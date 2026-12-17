# 第 17 天 · 检查模型回复能否解析

| 入口 | 今天动手做什么 | 完成标志 |
| --- | --- | --- |
| [Day 17 · 检查回复](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-decode) | 先猜第一份回复能否执行，再比较四个返回 200 的例子 | 能指出哪一层先发现问题，并用运行记录说明工具是否执行 |

## 收到回复后，先检查哪一层？

店员问“Redis 下线后商品查询怎么办？”商店助手把问题发给模型。假如模型一次发来下面两段，能直接执行第一段吗？

```text
{"call":{"name":"retrieve_runbook","query":"Redis"}}
{"answer":{"text":"已完成"}}
```

花括号包围一份 JSON 对象。第一份要求查手册，第二份声称已经完成。本实验要求一轮只有一个对象。即使两段单独都能读懂，连在一起也违反约定。下一例把两个指令放进同一个对象，试着找出差别。

```json
{"call":{"name":"retrieve_runbook","query":"Redis"},"answer":{"text":"已完成"}}
```

这次能读成一份对象。执行器接过来才发现，要求继续查工具的 call 和要求结束的 answer 同时出现。它无法选出本轮唯一的动作。

## 跟着请求读代码

从 [runLab](../labs/stack/cmd/agent-adapter-lab/main.go) 开始。它把 httpModel 放进 engine.Model，随后调用 [Trace](../labs/stack/agentruntime/replay.go) 记录事件。下面画的是一次正常查询。

```text
runLab 组装执行器，把问题交给 Trace
  └─ runToCompletion 反复调用 Engine.Advance
       ├─ 第 1 步  httpModel.Next 请求本机模型
       │           decodeReply 读出 call，暂存到 Pending
       ├─ 第 2 步  检查 Pending，执行手册工具
       │           结果加入 Observations，清空 Pending
       └─ 第 3 步  httpModel.Next 把结果交给模型
                   decodeReply 读出 answer，执行器核对引用
```

打开[循环代码](../labs/stack/agentruntime/eval.go)找 runToCompletion。对照上图数一次，三次推进中只有第 1 步和第 3 步发起 HTTP 请求。试着指出 extra 会在哪一步中断。图中 Pending 表示待办的工具调用，Observations 保存已经拿到的结果。

| 先后 | 谁负责 | 这一步要回答的问题 | 去哪里看 |
| --- | --- | --- | --- |
| 1 | HTTP 适配器 | 模型接口返回了什么状态码？ | [httpModel.Next](../labs/stack/cmd/agent-adapter-lab/main.go) 检查 status。503 在这里停止 |
| 2 | 适配器里的解码函数 | 能把整份文本读成约定的数据吗？ | 同一文件的 decodeReply。留意 decode_error |
| 3 | 执行器 | 下一步是查工具还是回答？ | [Engine.Advance](../labs/stack/agentruntime/engine.go) 检查 call 和 answer 只能选一个 |
| 4 | 工具执行步骤 | 允许调用这个工具吗？参数能用吗？ | 同一方法的 Pending 分支，检查通过后才调用工具函数 |

**适配器**负责把 HTTP 消息转换为程序可以处理的数据。**执行器**根据这些数据推进任务。分开写以后，即使有一天更换模型接口，工具权限检查仍可复用。第 16 天练的是工具完成后怎样配对，今天退回到更早的一步，检查工具请求有没有资格进入执行器。

## 在本机复现

用浏览器可以看录制的样例。想跑代码，在项目根目录开终端。需要 Go 1.26 或更高版本，不需要模型密钥。程序在本机临时启动一个 HTTP 服务，用固定回复复现故障。

```bash
cd labs/stack
go run ./cmd/agent-adapter-lab extra
go run ./cmd/agent-adapter-lab typo
go run ./cmd/agent-adapter-lab conflict
go run ./cmd/agent-adapter-lab ok
```

每次只复制一条命令输出的完整 JSON，到本课页面展开“看不懂终端输出？”对照。先找 exchanges 中第一轮的 status，再看 decode_error 或 reply，最后读 run.events。解析失败时只记录错误类别，因此原始回复示意见网页上方。

| 样例 | 最先发现的异常 | 任务结果 |
| --- | --- | --- |
| extra | 第一份对象后还有内容，记录 extra_content | model_execution_failed |
| typo | 把 query 拼成 qurey，解码器拒绝未知字段，记录 invalid_reply | model_execution_failed |
| conflict | 解析通过，执行器发现两条指令冲突 | invalid_model_decision |
| ok | 第一次提出查询，第二次读取工具结果并作答 | 引用 cache-fallback |

前三个样例的第一轮都返回 HTTP 200，事件都只有 run_failed，尚未提出可执行的工具请求。只看任务错误码无法区分前两种情况。第四个样例能看到 tool_requested 和 tool_completed。

## 动手验证一次误判

打开 [Go 测试](../labs/stack/cmd/agent-adapter-lab/main_test.go)，先运行下面的命令。预期两个测试都通过。

```bash
go test -count=1 -v ./cmd/agent-adapter-lab -run '^Test(DecodeReply|RejectedReply)$'
```

1. 在 main.go 的 decodeReply 里，暂时把 `decoder.DisallowUnknownFields()` 改为 `// decoder.DisallowUnknownFields()`，保存。
2. 再运行 `go run ./cmd/agent-adapter-lab typo`。默认解码器会忽略陌生字段，query 留为空字符串。此时观察 tool_requested 后的 tool_denied，工具输入检查报告 invalid_tool_input。工具函数仍未运行。
3. 重新运行测试，观察 typo 没有在解码阶段停止时的失败提示。恢复这行，确认测试重新通过。

**为什么还有第二次 Decode？** 第一次读取一个值。再次尝试读取时，遇到 EOF 表示已经到达输入结尾，尾部空格和换行可以接受。若又读到一个值，或者读到无法解析的多余字符，本课都拒绝整份回复。这条规则用于此处的单对象协议。流式接口会有自己的消息分隔规则。

**明天闭卷回答**　同样返回 200，并且都没有运行工具，怎样区分 HTTP 回复格式问题、决策冲突和参数不合法？试着为三种情况各指出一个不同的字段或事件。

下一课进入[第 18 天模型超时实验](agent-timeout.md)，观察收到 HTTP 200 后仍然读不完正文的情况。
