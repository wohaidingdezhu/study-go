# 跟着视频学 Go · 文具店里的 34 个小程序

配套课程是枫枫讲Go语言的[《8小时带你快速入门Go语言》](https://www.bilibili.com/video/BV14Cetz4E43/)。根据 B 站公开分集目录和时长对齐 P01～P34，共 7 小时 46 分 14 秒。这里用自己的项目故事、图解和 Go 代码复习同一主题，没有转录或复刻视频讲稿。

## 第一次学

1. 打开[Go 跟学第一集](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p01)。先读问题，再点「看 B 站第 1 集」。视频在新标签页打开。页面记录最近读的分集，不读取 B 站播放进度。
2. 回来按顺序点「起点」「处理」「结果」。先看懂一条数据发生了什么变化，再读代码里双斜杠后面的中文。
3. 电脑装好 [Go 1.22 或更新版本](https://go.dev/doc/install) 后，进入项目根目录。执行下面的命令。平板上可以直接读图和代码，不需要终端。
4. 每次只改一个值，重新运行，对照实际输出。切换到 Java、数据库或 AI 专题后，点「Go 入门」还能找到上次的分集。

```bash
go version
(cd go && go run ./cmd/go-course 1)
(cd go && go run ./cmd/go-course 6)
```

第一集打印「文具店开门了」。第六集打印 `[4 0 8]`。把末尾的数字换成正在看的集数。看[程序入口](main.go)可以知道为什么一条命令能选择不同例子。

## 六段阅读路线

| 从哪开始 | 重点理解 | 学完去项目里看 |
| --- | --- | --- |
| [P01～05](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p01) | 运行环境、赋值、输入、字节与文字 | [网页怎样拼好中文](../ai-shop/app.js) |
| [P06～14](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p06) | 数组和切片、map、分支循环、参数、指针与 defer | [工具名怎样对应实际操作](../ai-shop/assistant.go) |
| [P15～19](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p15) | 结构体、字段标签、方法和接口 | [商品字段和 Store 接口](../../order/store.go) |
| [P20～24](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p20) | 并发、通信、截止时间、共享数据与错误 | [模型请求怎样取消](../ai-shop/model.go) |
| [P25～28](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p25) | 泛型、文件读写、测试正常值与边界 | [如何验证助手查到真实库存](../ai-shop/assistant_test.go) |
| [P29～34](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p29) | 反射、SQL 参数、TCP、HTTP 与独立程序 | [编译并运行文具店助手](../ai-shop/README.md) |

优先做 AI 应用时，可以先跟到 P28，再读 P32～34。P29～31 在需要理解结构体标签和数据库映射时回来看。之后打开[AI 全栈实战第一课](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=shop-model)，让工具查询代替写死的库存数字。

## 常见卡点

- **终端提示找不到 go.mod**　检查你所在的目录。看到 go、java 和 web 三个文件夹时，才按上面的完整命令运行。如果已进入 go 目录，直接执行 `go run ./cmd/go-course 6`。
- **不知道怎样改代码**　例如第六集打开 [basics.go](basics.go)，找 `// P06`，把 `front[0]--` 换成 `front[1]++`，保存后重跑。结果应是 `[5 1 8]`。试完恢复原行。
- **第 13、16 集概念相近**　先看传值与传地址，再看方法的接收者。Go 的参数都会复制，嵌入字段是组合的一种写法。
- **第 32 集提示无法监听端口**　这个例子只在本机回环地址临时建立 TCP 连接。受限环境可先读图解，再在自己的电脑上运行。

## 核对输出

```bash
(cd go && go test -v -count=1 ./cmd/go-course)
(cd go && go test -race ./cmd/go-course)
```

[测试](main_test.go)逐集运行 Go 函数，用[网页图解的预期值](../../../contracts/go-course.json)检查输出。P28 额外验证购买边界。修改示例用于练习后，先恢复预期行为再跑全套测试。
