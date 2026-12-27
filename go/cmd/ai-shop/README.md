# 文具店助手 · 本机运行指南

先在浏览器读[第一课](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=shop-model)。这五课共用一个小程序，每次只问一个问题。它能查商品和翻手册，没有下单权限。网页教材是预先核对过的回放。下面的命令会在你的电脑上启动独立程序，不会读取学习记录。

## 第一次运行

用电脑打开终端，进入下载好的 study-go 文件夹。运行 `go version`，确认版本至少是 Go 1.22。已安装 Go 时，演示模式不用下载模型、安装数据库或填写密钥。下面是 macOS 或 Linux 命令。

```bash
(cd go && go run ./cmd/ai-shop)
```

保持终端开着，用同一台电脑打开 [http://127.0.0.1:8096](http://127.0.0.1:8096)。页面预填了「1 号商品还剩几本？」。按「发送问题」，对照上方执行过程和下方回答。停服务时回到终端按 Control + C。

| 试着问 | 观察过程 | 看完应该能解释 |
| --- | --- | --- |
| 1 号商品还剩几本？ | stock → 商品 1 → 5 本 | 1 是编号，5 是库存 |
| 库存 999 | stock → 没有记录 | 查不到商品和卖完是两件事 |
| 几天内能退货？ | manual → 退货条款 | 核对未拆封、签收后 7 天内、凭订单号三个条件 |
| 能修铅笔吗？ | manual → 没有依据 | 没有资料，不能断言商店不提供维修 |

演示模式只认识固定写法。要查商品请用「库存 1」或「1 号商品还剩几本？」。订单应用 8080 和助手 8096 各有一份内存，两个进程的数据互不影响。

## 沿着一条问题读代码

```text
浏览器提问 ──POST /ask──→ Go 接口 ──问题、工具说明──→ 模型
                            ↑                         │
                            └──── stock 或 manual ─────┘
                            │
            ┌───────────────┴───────────────┐
         查商品表                     检索手册段落
            └───────────────┬───────────────┘
                            ↓
浏览器显示依据 ←── source ── Go 把工具结果交给模型
浏览器拼接回答 ←── delta ─── Go 转发模型生成的每一段文字
浏览器恢复按钮 ←── done ──── 完成，出错则显示 error
```

| 课 | 打开源码，从这里读 | 试着改变一处 |
| --- | --- | --- |
| 1 · 接入模型 | [model.go](model.go) 的 choose 和 generate | 对比两次发给 /api/chat 的 messages、tools、stream |
| 2 · 流式交互 | [app.js](app.js) 的 readEvents 和 [main.go](main.go) 的 ask | 在浏览器网络面板打开 ask，看看收到的 delta 怎样连成完整句子 |
| 3 · 只读工具 | [assistant.go](assistant.go) 的 execute → [store.go](../../order/store.go) 的 Product | 发送「库存 0」，对比「库存 999」，前者会在读表前停止 |
| 4 · 检索资料 | [manual.md](manual.md) → [retrieve.go](retrieve.go) | 临时把 7 天改为 10 天，重新运行后核对原文和回答，再恢复 7 天 |
| 5 · 验证与交付 | [assistant_test.go](assistant_test.go) 的 TestToolBoundary | 读懂测试如何先买走两本，再查到三本。测试用自己的库存 |

想看原始事件，可以在另一个终端执行下面这条命令。`-N` 让 curl 尽快显示收到的内容。

```bash
curl -N http://127.0.0.1:8096/ask -H 'Content-Type: application/json' -d '{"question":"库存 1"}'
```

## 可选 · 打开真实模型

先在同一台电脑上[安装并启动 Ollama](https://ollama.com/download)。下载模型需要网络、磁盘和内存，可先运行 `ollama list` 看已有模型。下面以支持工具调用的 qwen3 为例。先停止之前的助手，再从仓库根目录运行。

```bash
ollama pull qwen3
(cd go && SHOP_MODEL=qwen3 go run ./cmd/ai-shop)
```

发问题后看「运行方式」是否写着「本机模型」。第一轮让模型生成工具名和参数。Go 只接受一次只读调用，查到资料后将原问题、模型的调用请求、工具结果一起发回模型。第二轮不再提供工具，逐段读取回答。若没有提出调用，页面提示补充问题。若服务报错，页面会显示原因，不会偷偷换回演示模式。

可单独增加向量模型。标题匹配失败后才比较语义。换用「什么时候寄出？」观察能否命中「配送」。实际结果取决于模型和阈值，不能保证命中。

```bash
ollama pull embeddinggemma
(cd go && SHOP_MODEL=qwen3 SHOP_EMBED=embeddinggemma go run ./cmd/ai-shop)
```

手册是三段教学样例，按标题切段，在内存里取最高分的一段。若要把它扩成多人知识库，下一步应增加文档导入、按用户过滤、持久化索引、重排序和版本更新。这里的原文由程序直接展示，模型仍可能误读原文。

协议对照见 [工具调用](https://docs.ollama.com/capabilities/tool-calling)、[模型流式输出](https://docs.ollama.com/capabilities/streaming)和[向量接口](https://docs.ollama.com/api/embed)。

## 验证和打包

```bash
(cd go && go test -v -count=1 ./cmd/ai-shop)
(cd go && go build -o /tmp/study-ai-shop ./cmd/ai-shop)
/tmp/study-ai-shop
```

先从终端找到 PASS。第一条命令检查确定性样例、拒绝未开放的工具、库存变化、模拟的模型协议和中断。第二条把网页、脚本和手册编入一个程序。第三条启动这个程序。若要分享给使用同一操作系统和处理器架构的同学，可给出该程序、这份启动说明和测试记录。它只监听本机，没有用户系统，请勿直接暴露到公网。

用真实模型时把四个问题各问三次。每次记下模型名称、问题、选中的工具、原文、首段等待时间和回答错误。比如 12 次里有 10 次选对工具，就记录 10/12，并保留选错的两例。这个数字只是计算示例，不能当作实测结果。调整工具说明后重复测，比较同一批问题。

## 常见卡点

- **找不到 go.mod**。确认当前目录能看到 go、web 和 docs 三个文件夹。
- **网页打不开**。先看终端进程是否仍在运行。出现 address already in use 时，检查之前的助手是否还没停止。
- **模型返回 404**。用 `ollama list` 对照完整的模型名称和标签，确认启动的是本机模型服务。
- **只看到最终答案**。固定规则回得很快。先用课程里的手动回放逐条观察，再去网络面板看原始响应。
- **手册修改后结果没变**。资料编译时嵌入程序，需要重新运行 go run 或重新构建。
