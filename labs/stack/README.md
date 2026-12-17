# Go 进阶实验 · 商店助手与订单系统

这里有两组独立练习。Agent 命令在本机运行，也可以单独启动 Docker 订单系统。以下命令都从仓库根目录执行。括号里的 `cd` 只影响这一条命令。

## 用 Go 跑商店助手

需要 Go 1.26+，首次可能需要下载依赖。下列命令使用固定规则模型，不需要外部模型密钥或数据库。HTTP 实验会临时监听本机端口，结束后自动关闭。

```bash
(cd labs/stack && go run ./cmd/agent-runtime trace ops-runbook-v1 'Redis 下线后商品查询怎么办？')
```

先找 `tool_requested` 里的工具名，再读 `tool_completed` 里的证据，最后看 `run_completed` 是否引用 `cache-fallback`。换成“如何烤面包？”再跑一次，观察查找完成但没有匹配资料时的结果。

| 想练什么 | 在仓库根目录运行 | 怎么核对 |
| --- | --- | --- |
| [用原文判断回答](cmd/agent-evidence-lab/main.go) | `(cd labs/stack && go run ./cmd/agent-evidence-lab)` | 比较四句答复，找出凭空加上的耗时保证 |
| [写库存工具](cmd/agent-stock-lab/README.md) | `(cd labs/stack && go test -tags practice -v ./cmd/agent-stock-lab)` | 起步代码有意留空，前两类查询需要补全 |
| [两轮模型请求](../../docs/agent-http-lab.md) | `(cd labs/stack && go run ./cmd/agent-adapter-lab ok)` | 两轮模型请求之间只有一次工具查询 |
| [调用编号](../../docs/agent-call-id.md) | `(cd labs/stack && go run ./cmd/agent-call-lab)` | 乱序结果能配对，重复、缺失、陌生编号被拒绝 |
| [校验模型回复](../../docs/agent-reply.md) | `(cd labs/stack && go run ./cmd/agent-adapter-lab extra)` | 状态码为 200，解码时发现多余内容 |
| [超时排查](../../docs/agent-timeout.md) | `(cd labs/stack && go run ./cmd/agent-adapter-lab stalled)` | 收到 200，但正文读取超时。换成 late 再比较 |

读代码时，从[模型适配器](cmd/agent-adapter-lab/main.go)进入[执行器](agentruntime/engine.go)。运行 `(cd labs/stack && go test ./...)` 检查普通测试。库存题的待填测试需要显式加上 `-tags practice`。想观察任务中断、接手与回滚，再使用[独立的 Agent 容器实验](../agent-runtime/README.md)。

## 用 Docker 跟踪订单

准备 Docker Engine 和 Compose。服务在容器内编译。下列命令启动订单 API、数据库、缓存、消息队列、事件发布程序和 Java 通知服务。

```bash
docker compose -f labs/stack/compose.yaml up --build --wait
docker compose -f labs/stack/compose.yaml ps
curl -fsS http://127.0.0.1:8082/products/1
```

首次初始化应看到 Notebook，库存 5。若已有数据卷，库存会沿用上一次实验的值。跟着[一笔订单](../../docs/07-trace-an-order.md)读 [HTTP 入口](main.go)、[持久化](store.go)、[消息发布](relay.go)和 [Java 消费者](../../java/src/main/java/study/NotificationWorker.java)。

学完执行 `docker compose -f labs/stack/compose.yaml down` 停止这组服务并保留数据。需要隔离故障实验时，按[独立练习栈](../../docs/15-capstone.md#启动独立练习环境)使用 18082。
