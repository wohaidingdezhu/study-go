# 第 18 天 · 一次模型请求能等多久

| 入口 | 今天动手做什么 | 完成标志 |
| --- | --- | --- |
| [Day 18 · 排查模型超时](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-timeout) | 改三次等待上限，再对照四份 Go 记录 | 能说出超时发生在哪一步，以及为什么不能凭 200 判断模型已给出答案 |

## 为什么收到 200 仍会超时？

店员问“Redis 下线后商品查询怎么办？”商店助手把问题发给模型。HTTP 响应有两部分。**响应头**带回状态码等信息，**正文**里才有模型要执行的指令。看到 HTTP 200 时，正文可能还在路上。

**超时**指程序等到了设定的时间上限，停止等待。下面假定一轮请求在第 200 毫秒收到响应头，第 600 毫秒读完正文。1000 毫秒等于 1 秒。先预测，再回网页按三个按钮验证。

| 从请求发出开始最多等 | 已收到的内容 | 这时能做什么 |
| --- | --- | --- |
| 100 毫秒 | 还没收到状态码 | 记录等待响应头超时 |
| 400 毫秒 | 已收到 200，正文不完整 | 停止读取，保留 200 和超时原因 |
| 800 毫秒 | 已经读完正文 | 进入[上节课的 JSON 检查](agent-reply.md) |

重点看中间一行。400 毫秒是这一轮从开始到结束的上限。收到响应头时已经过去 200 毫秒，只剩 200 毫秒等正文。若助手调用两轮模型，每轮的时间会重新计算。给整个任务设置总时限时，还要把工具耗时和后续轮次算进去。

## 读懂四份 Go 记录

网页上半段用假设的时间练预测。下半段展示本机运行记录。为稳定复现问题，Go 程序让模拟接口在指定位置停住，客户端只等 500 毫秒。程序会在本机监听临时端口，不需要 Docker 或模型密钥。

从项目根目录打开终端，安装 Go 1.26 或更新版本后运行。每次只把一份完整输出粘贴到练习页，先查 exchanges 的第一条记录，再看 run.events。

```bash
cd labs/stack
go run ./cmd/agent-adapter-lab late
go run ./cmd/agent-adapter-lab stalled
go run ./cmd/agent-adapter-lab busy
go run ./cmd/agent-adapter-lab ok
```

| 情景 | status 状态码 | transport_error 传输错误 | 能确定的事实 |
| --- | --- | --- | --- |
| late | 没有这个字段 | timeout | 客户端没等到响应头，不能推断服务端是否收到了请求 |
| stalled | 200 | timeout | 收到了响应头，读正文时超时，无法交给模型回复解析器 |
| busy | 503 | 无 | 服务明确回复暂时不可用 |
| ok | 200 | 无 | 再看第二轮和 tool_completed，确认手册查询已完成 |

前三组的任务都报告 model_execution_failed，事件只有 run_failed，查手册工具都没有执行。只看任务最后一行会漏掉差别。若看到 decode_error，说明已进入回复校验阶段。例如第 17 天的 typo 是拼错字段，本次 stalled 连正文都没有读完。

## 带着记录读 Go

在 [main.go](../labs/stack/cmd/agent-adapter-lab/main.go) 中搜索下面的名字，按顺序跟一遍。

1. **runLab** 设置 client.Timeout。两个故障样例等 500 毫秒。这个值只用来演示，实际要根据服务耗时和用户能等待的时间选取。
2. **modelServer** 模拟模型服务。late 暂时不写回复。stalled 写出半段 JSON 并用 Flush 立即发给客户端。两者都会观察请求的取消信号。
3. **httpModel.Next** 调用 client.Do。若此处就超时，来不及填入 status。若收到 200，继续用 io.ReadAll 读取正文。读取失败时停止，避免用半份回复发起工具调用。演示程序还把单份回复限制在 64 KiB，超过上限会得到 reply_too_large。
4. **transportError** 区分超时、主动取消和其他传输错误。主动取消是调用方要求提前结束。Go 的 context 可以把这个信号从外层任务传给 HTTP 请求。
5. **defer** 注册的函数在 Next 返回时保存记录。这样提前返回的错误也能在 exchanges 中找到。把记录动作放到最后一条成功路径上，会漏掉两种超时。

## 动手改一次，再恢复

在同一个终端里先运行[这组测试](../labs/stack/cmd/agent-adapter-lab/main_test.go)。测试检查保留下来的字段和执行事件，不依赖电脑刚好在第 500 毫秒完成。

```bash
go test -count=1 -v ./cmd/agent-adapter-lab -run '^Test(TimeoutStage|CanceledRequest|ReplySize)$'
```

打开 main.go，在 stalled 分支只给 `w.(http.Flusher).Flush()` 加上行首注释 `//`。保持写入半段正文的代码不变。再跑 stalled 和上面的测试。本机这个短回复通常会留在服务端缓冲区，客户端没有及时收到 200，测试会提示状态码不符合预期。去掉注释，再跑一次，确认恢复为 200 和 timeout。

**面试追问**　如果超时的是提交订单，能直接再下一次吗？客户端没有收到回复时，服务端仍可能已经创建订单。先按原业务编号查询结果，必要时按接口约定带同一个幂等键和相同参数重试。可以回到[下单重试练习](https://wohaidingdezhu.github.io/study-go/#/tasks/idempotency)观察库存变化。
