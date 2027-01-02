# 跟着视频学 Go · 文具店里的 34 个小程序

配套课程是枫枫讲Go语言的[《8小时带你快速入门Go语言》](https://www.bilibili.com/video/BV14Cetz4E43/)。根据 B 站公开分集目录和时长对齐 P01～P34，共 7 小时 46 分 14 秒。这里用自己的项目故事、图解和 Go 代码复习同一主题，没有转录或复刻视频讲稿。

## 第一次学

1. 打开[第一课](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p01)，从 `func main()` 开始读。双斜杠后面的中文是注释，运行时会跳过。
2. 点「改店名」，看高亮行和预期输出。代码下面有三步图解。点「处理」，页面会标出对应的行，显示一句注释。再点一次即可收起。右上角可以打开对应的 B 站视频。
3. 安装 [Go 1.22 或更新版本](https://go.dev/doc/install)，选「原例」并下载。在下载目录打开终端，执行 `go run lesson01.go`。切换到改动版时，文件名变为 `lesson01-alt.go`。每次只运行一个文件。
4. [网站首页](https://wohaidingdezhu.github.io/study-go/)会记住本浏览器上次打开的分集和版本。[Go 和 Java 对照](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=start)保留了原来的 9 步图解。

下载的单文件只依赖标准库。想同时阅读仓库中共用入口的版本，可以在项目根目录运行以下命令。

```bash
go version
(cd go && go run ./cmd/go-course 1)
(cd go && go run ./cmd/go-course 6)
```

第一集打印「文具店开门了」。第六集打印 `[4 0 8]`。把末尾的数字换成正在看的集数。看[程序入口](main.go)可以知道为什么一条命令能选择不同例子。

## 在网页上改一处，看结果

每一集都有「原例」和一个改动按钮。绿色标记指出实际改了哪里。网页显示预期输出，发布时通过 `node web/check-go-programs.mjs` 编译并运行全部 68 个单文件版本来核对结果，手机上可以直接来回比较。打开源码会看到仓库里的原版，返回时会保留所选版本。已有分集书签仍能用。

| 可以先看 | 对照哪两种结果 | 对应的项目问题 |
| --- | --- | --- |
| [P07 · 查无商品](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p07&case=change) | 数量都是 0，第一条查询的存在标记从 true 变为 false | 助手能说“卖完”吗？ |
| [P13 · 接住返回值](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p13&case=change) | 忽略第一次结果是 5 → 3，写回则是 3 → 1 | 解码器为什么接收变量地址？ |
| [P33 · 读 HTTP 状态](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p33&case=change) | 查 1 号返回 200 和库存 5，查 999 号返回 404 | 怎样避免把错误正文当成库存记录？ |

有「在 AI 助手里看这句」的分集可以跳到项目对应行。先读旁边的中文说明，再点进去找上下文。

电脑已装 Go 和 Node.js 18+ 时，也可以运行预设改法。以下两条命令分别运行第 13 集的原例和改动例。第二条在编译时只替换指定片段，不写回本地源码。

```bash
(cd go && go run ./cmd/go-course 13)
node web/check-go-variants.mjs 13
```

## 第三集加餐 · 变量在哪里可见

打开 [P03 · 声明变量与重新赋值](https://wohaidingdezhu.github.io/study-go/#/basics/go?at=p03)，在代码下切换「声明」「预览」「确认」。[独立示例](../variable-scope/main.go)用两个函数对比同名的局部变量和包级变量。运行 `(cd go && go run ./cmd/variable-scope)`，两次「包里看到」依次为 5 和 3。这里只用包级库存讲解作用域，正式的并发库存服务还要控制多个请求同时读写。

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
