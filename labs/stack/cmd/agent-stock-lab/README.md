# 给商店助手写一个库存工具

店员昨天问“缓存掉线怎么办”，助手查的是故障手册。今天问“2 号商品还有几本”，答案要从库存表里取。这次你来写实际读取数据的 Go 函数。程序使用固定规则选择工具，库存放在内存里。整堂课只需要 Go 1.26 或更高版本，首次构建可能需要联网下载模块。

## 先用浏览器试一试

打开[第 4 天库存工具](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-stock-tool)。网页展示预先运行的 Go 结果，不会编译你电脑上的文件。

1. 选“起步代码”，点 2 号。助手说没找到商品，但表中明明有它。猜猜工具漏了什么。
2. 选 `if !found || count == 0`。这里的 `!` 表示取反，`||` 表示两边有一个成立就算成立。分别查 2 号和 999 号，找出哪次本来应该有引用。
3. 只改判断条件，让三个编号都通过。收起答案，试着用一句话解释为什么不能只看数量。

## 1. 先跑，再读一次轨迹

从仓库根目录开始，在同一个终端依次运行：

```bash
cd labs/stack
go run ./cmd/agent-stock-lab '库存 2'
go test -tags practice -v ./cmd/agent-stock-lab
```

起步代码还没有查表，所以 2 号会得到“未找到该商品”。四个测试里，“有货”和“卖光”应当失败，“查无商品”和“原功能”应当通过。若出现找不到 go.mod，先确认终端所在目录是 labs/stack。

在输出的 events 里读三处：tool_requested 中的 query 是模型交给工具的商品编号；tool_completed 中的 evidence 是工具实际查到的记录；run_completed 中的 citations 指向回答使用的记录。第一次运行就可能显示 succeeded，这表示流程走完了。业务结果对不对，要用库存表和测试核对。

## 2. 只改一个函数

打开 [stock.go](stock.go) 的 lookupStock。输入 id 是商品编号，返回值是证据列表和错误。库存表已有两行：

| 输入 | 工具应返回 | 助手应回答 |
| --- | --- | --- |
| 库存 1 | 一条，编号 stock-1 | 库存 5 本 |
| 库存 2 | 一条，编号 stock-2 | 库存 0 本 |
| 库存 999 | 零条 | 未找到该商品，引用为空 |

Go 读取 map 时可以一次拿到数量和存在标记。先根据存在标记判断是否查到，再用数量生成证据。只判断数量是否等于零，会把第二行和第三行混在一起。

## 3. 重跑并解释结果

```bash
go test -tags practice -v ./cmd/agent-stock-lab
go run ./cmd/agent-stock-lab '库存 2'
go run ./cmd/agent-stock-lab '库存 999'
```

想核对自己的结果，可以在课内展开“粘贴我的 Go 运行结果”。只复制一次 `go run` 输出的完整 JSON，从第一行的 `{` 到最后一行的 `}`。页面按初始库存表核对 1、2、999 号的工具记录、答复和引用。它不检查 Go 源码或新加的商品。粘贴内容不保存。

当四个用例都显示 PASS，合上代码解释“库存 0 本”为什么仍然能引用 stock-2。再给库存表增加一个自己选的编号，先预测工具返回值，再用命令核对。把这次输入和引用存进工作台记录。

## 卡住时对照

先把下面的代码放在原函数的 TODO 处，替换最后的 return，并在文件顶部的 import 里加入 "fmt"。保留函数开头对任务取消的检查。

```go
count, found := inventory[id]
if !found {
    return nil, nil // 查询正常结束，表里没有这件商品。
}
return []agentruntime.Evidence{{
    ID:   "stock-" + id, // 同一件商品使用稳定的来源编号。
    Text: fmt.Sprintf("库存 %d 本", count),
}}, nil
```

要追踪谁执行了你的函数，可以读 [工具注册与模型选择](main.go)，再看[验收代码](stock_test.go)怎样核对工具结果和最终引用。
