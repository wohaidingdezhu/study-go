# 第 11～14 天 · 用 Go 接通商店助手的模型接口

你已经见过助手查手册。接下来把“决定查什么”和“执行查询”分成两段程序来观察。Go 执行器通过 HTTP 向本机临时服务请求下一步决策。这个服务按固定规则回复，方便你重复同一次实验。没有外部模型费用。真实模型接入还要处理供应商的消息格式、授权和调用标识。

| 入口 | 今天动手做什么 | 合上讲义后能解释什么 |
| --- | --- | --- |
| [Day 11 · 读懂两轮请求](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-request) | 对照两次请求和一次工具执行 | 为什么问一次问题要请求两次模型 |
| [Day 12 · 让模型看到工具结果](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-results) | 临时拿掉结果回填，再亲手补回 | 为什么查到零条也要保留查询记录 |
| [Day 13 · 定位两类失败](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-failures) | 复现 503 和 200 下的两种错误 | 从哪一层开始排查，工具有没有执行 |
| [Day 14 · 验收自己的改动](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-check) | 写一条 Go 断言，观察失败并修复 | 为什么需要同时检查请求、结果和回答 |

每节课从项目顶层打开一个新终端，运行 `cd labs/stack` 后再执行下文命令。首次编译可能需要下载 Go 模块。找不到 go.mod 时，检查当前目录是否包含 labs/stack 下的 go.mod。找不到 agent-adapter-lab 时，检查本机项目是否已包含本课目录。

## 模型请求经过了哪些步骤？

```bash
go run ./cmd/agent-adapter-lab ok
```

先从输出里找 exchanges，它按时间记录了两轮 HTTP 通信。JSON 用花括号包一组有名字的字段，方括号包一组按顺序排列的值。序号从 0 开始，exchanges[0] 是第一轮。

| 在哪里看 | 看到什么 | 说明什么 |
| --- | --- | --- |
| 第一轮 request.results | null | 暂时还没有调用工具的记录 |
| 第一轮 reply.call | retrieve_runbook 和问题 | 模型提出查询。执行器还要检查权限、参数，再执行工具 |
| 第二轮 request.results | 一条查询记录，里面有 cache-fallback | 本地 Go 工具已经查完，模型现在可以读到手册 |
| 第二轮 reply.answer | 回答和引用 | 模型决定结束。执行器还要检查引用是否来自本次结果 |

再去看 run.events。这里有提出工具请求、工具执行完成、任务完成三个事件。中间那次查手册是本机函数调用，所以只出现两轮模型 HTTP 请求。试着把两种计数画在同一条时间线上。

打开 [HTTP 适配器](../labs/stack/cmd/agent-adapter-lab/main.go) 找到 Next。json.Marshal 把 Go 数据变成发送用的字节，client.Do 发请求并等响应，Decode 把返回的 JSON 读回结构体。Go 靠方法签名满足 Model 接口，Java 中可以用 implements 和 HttpClient 表达相同分工。[模型接口与执行器](../labs/stack/agentruntime/engine.go)

## 查过却没找到，怎样告诉模型？

```bash
go run ./cmd/agent-adapter-lab empty
```

问“如何烤面包”时，第一轮没有工具记录。第二轮 results 有一条记录，其中 evidence 是空数组。助手可以据此说明手册里没有匹配条目。记录的是做过哪些事，证据是做完后找到了什么。

**动手改一次。** 用编辑器打开本机的 labs/stack/cmd/agent-adapter-lab/main.go，找到 buildInput。只在下面一行开头加上两个斜杠，把它临时变成注释，保存后再次运行同一条命令。

```go
Results:  state.Observations,
```

这次每轮都看不到先前的查询，模型会重复请求。执行器把步数上限设为 6，并留最后一步报告终止原因。你会看到三轮模型请求、两次工具完成，第六步以 step_budget_exceeded 结束。最后一次请求尚未执行工具就触发了预算限制。

**亲手恢复。** 在 buildInput 的结构体中补回这一行，保留行末逗号。重跑 empty，再跑 ok。两次都应完成，各自有两轮请求，分别引用零条和一条。若仍反复调用，检查保存的是不是运行命令所在项目里的文件。

## 收到 200，为什么还是失败了？

分别运行两次，每次复制一份输出到课内查看器。

```bash
go run ./cmd/agent-adapter-lab busy
go run ./cmd/agent-adapter-lab conflict
```

busy 模拟服务暂不可用。适配器收到 HTTP 503 后返回错误，执行器统一记为 model_execution_failed。仅凭这个通用错误名无法断定原因是 503，要回看 exchanges 中的 status。客户端也设置了三秒超时，超时和已收到 503 是两种情况。

conflict 返回 HTTP 200，响应里同时有 call 和 answer。执行器要求二选一，因此记为 invalid_model_decision。两次运行都在第一步结束，run.events 只出现 run_failed。找出 [Advance](../labs/stack/agentruntime/engine.go) 判断这两个字段的那一行，想一想两个都缺时会怎样。

程序会把故障轨迹打印出来供复盘。请读 run.status 判断助手任务成败，终端能打印出 JSON 只说明演示程序已输出结果。

## 改过代码，怎样知道助手还可靠？

```bash
go test -count=1 -v ./cmd/agent-adapter-lab -run '^TestShopAdapter$'
```

-count=1 强制这次实际执行测试，-v 打印各用例，-run 选中指定测试。先看 ok、empty、busy、conflict 是否都通过。故障样本的 PASS 表示程序按预期拒绝了错误结果。若前两项失败，先检查第 12 天是否补回了 Results。

**给空结果增加一句验收条件。** 打开 [main_test.go](../labs/stack/cmd/agent-adapter-lab/main_test.go)，在 first, second := 那行前面加入下面几行。前面的检查已经确认了 run.Answer 存在。断言是写在测试中的预期，t.Fatalf 会报告实际值并结束当前子用例。

```go
// 故意写一个错误预期，确认测试确实能发现错误。
if tc.scenario == "empty" && run.Answer.Text != "找到了烤面包的方法" {
    t.Fatalf("无匹配时的实际答复是 %q", run.Answer.Text)
}
```

先预测哪一项会失败。重跑测试，确认只有 empty 失败。再用第 12 天的 empty 输出独立核对合适的预期，确认回答明确说明没有匹配条目，再把错误句子改为“运行手册里没有匹配的条目。”并同步更新注释。保留句号，再跑一次，四项都应通过。

这条逐字比较适合当前固定回复。换成允许多种措辞的模型后，还应判断回答是否如实说明缺少资料、是否编造内容。对照[接入真实模型前的验收单](agent-app-roadmap.md#真实模型接入的验收单)，列出你还要补测的一种失败。

完成四个用例后，打开[第 15 天独立排查](agent-diagnosis.md)，合上代码辨认五份没有标注场景名的记录。
