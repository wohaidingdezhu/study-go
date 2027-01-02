import { courseChange, courseExcerpt, courseStage, courseStep } from './go-course.js';

// 简短的课名用于目录。每一课只在代码上方留一个值得观察的问题。
export const goTopics = [
  ['第一段 Go 程序', '从 main 开始，Println 把文字打印到终端。'],
  ['运行环境', 'GOARCH 保存目标处理器的名称。试试两种比较符号。'],
  ['变量与赋值', '用 := 创建变量，用 = 更新它的值。'],
  ['输入与输出', '用 & 指定把读到的数字存在哪里。'],
  ['字符串与中文', '一个汉字在 UTF-8 里用了几个字节？'],
  ['数组与切片', '切片和原数组共享数据，修改一边就能在另一边看到。'],
  ['map 查值', '看第二个返回值，区分库存为 0 和查不到商品。'],
  ['if 条件判断', '条件成立时进入花括号，return 让函数提前结束。'],
  ['switch 分支', '匹配到哪一个 case，就执行哪一段代码。'],
  ['for 循环', 'range 每次取出一个元素，累加到 total。'],
  ['continue 与 break', 'continue 跳过这一轮，break 直接结束循环。'],
  ['函数与返回值', '一次调用可以同时返回剩余数量和是否成功。'],
  ['值与指针', '传值会复制数字，传地址可以修改原来的数字。'],
  ['init 与 defer', 'init 在 main 前运行，defer 把调用留到函数退出时。'],
  ['结构体', '用一个结构体把名称和数量放在一起。'],
  ['嵌入与指针接收者', '去掉接收者的星号，补货后原库存还会变吗？'],
  ['JSON 标签', '标签决定编码成 JSON 后的字段名。'],
  ['类型与别名', '定义类型时多写一个等号，结果有什么不同？'],
  ['接口', '接口规定需要哪些方法，具体数据由实现提供。'],
  ['协程与等待', 'go 启动任务，Wait 等任务结束。'],
  ['channel 通道', '用箭头的方向区分发送和接收。'],
  ['select 与超时', '一直收不到回复时，怎样结束等待？'],
  ['并发与 sync.Map', '两个协程写入同一个键，最后有几条记录？'],
  ['错误与恢复', '先检查输入错误，再观察延迟函数如何捕获 panic。'],
  ['泛型', '同一个函数可以分别处理数字和字符串。'],
  ['读取文件', 'ReadFile 得到字节，转成字符串后才能看到文字。'],
  ['写入文件', '写完时位置在末尾，读之前先移动到目标位置。'],
  ['单元测试', '把算出的结果与预期值对比。'],
  ['反射与修改值', '用指针取得原变量，才有机会修改它。'],
  ['反射与字段标签', '用相同的下标找到字段的标签和值。'],
  ['SQL 参数', '列名来自标签，实际的值用单独的参数传递。'],
  ['TCP 收发', '客户端和服务端如何在本机传递一行文字？'],
  ['HTTP 状态码', '先看状态码，再决定能不能读取库存。'],
  ['编译与运行', '构建出的程序可以检查自己的目标平台。'],
];

// 前几课直接在 main 中写语句，读者还不需要了解辅助函数或返回值。
function firstProgram(part, changed) {
  if (part === 1) return `package main // 声明这是可执行程序

import "fmt" // 引入打印工具

func main() { // 程序从这里开始
	// 双引号里是要显示的文字
	fmt.Println("${changed ? '星光' : ''}文具店开门了")
}`;
  if (part === 2) return `package main

import (
	"fmt"
	"runtime" // 提供程序运行环境的信息
)

func main() {
	// GOARCH 是目标处理器名称，例如 arm64。
	// %t 会打印 true 或 false。
	// != 表示不相等，== 表示相等，"" 是空字符串。
	fmt.Printf("${changed ? '架构名为空' : '能识别架构'}：%t\\n", runtime.GOARCH ${changed ? '==' : '!='} "")
}`;
  if (part === 3) return `package main

import "fmt"

func main() {
	stock := 5         // 初始库存为 5
	stock = stock - ${changed ? 1 : 2}  // 扣掉卖出的数量
	fmt.Println(stock) // 打印剩余数量
}`;
  if (part === 4) return `package main

import (
	"fmt"
	"strings"
)

func main() {
	input := strings.NewReader("${changed ? 'abc' : '2'}") // 模拟键盘输入
	var count int // 准备一个存整数的变量
	// &count 是变量的地址。下划线表示忽略读入的个数。
	_, err := fmt.Fscan(input, &count)
	if err != nil { // 读不到整数时，提前结束
		fmt.Println("数量无效")
		return
	}
	fmt.Printf("买 %d 本\\n", count)
}`;
  if (part === 5) return `package main

import (
	"fmt"
	"unicode/utf8"
)

func main() {
	name := "${changed ? 'Go' : '铅笔'}"
	size := len(name) // 计算字节数
	count := utf8.RuneCountInString(name) // 计算码点数
	fmt.Printf("%d 字节，%d 个码点\\n", size, count)
}`;
  if (part === 33) return `package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
)

func main() {
	// 只给 1 号商品注册路由，其他路径会得到 404。
	mux := http.NewServeMux()
	mux.HandleFunc("/products/1", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, "库存 5")
	})

	// 模拟请求，无需启动服务器或连接数据库。
	path := "/products/${changed ? 999 : 1}"
	req := httptest.NewRequest("GET", path, nil)
	reply := httptest.NewRecorder()
	mux.ServeHTTP(reply, req)
	if reply.Code == http.StatusNotFound {
		fmt.Println("HTTP 404，没找到商品")
		return
	}
	fmt.Printf("HTTP %d，%s\\n", reply.Code, reply.Body.String())
}`;
}

// 从已有 Go 源码中提取本集使用的声明，确保复制出去的文件不依赖其他章节。
const prerequisites = { 16: [15, 'type item struct'], 28: [12, 'func remaining'], 31: [30, 'type row struct'] };
export function lessonProgram(files, lesson, changed = false) {
  const { part } = lesson;
  const simple = firstProgram(part, changed);
  if (simple) return simple + '\n';
  const source = files[courseStage(part)[3]];
  const pair = courseChange(source, lesson);
  let body = changed ? pair.modified : pair.original;
  const needs = prerequisites[part];
  if (needs) {
    const [from, declaration] = needs;
    const earlier = courseExcerpt(files[courseStage(from)[3]], from);
    const start = earlier.indexOf(declaration);
    const end = earlier.indexOf('\n}', start);
    if (start < 0 || end < 0) throw Error('找不到 ' + declaration);
    body = earlier.slice(start, end + 2) + '\n\n' + body;
  }
  // 根据实际引用决定导入哪些标准库，改动版需要重新计算。
  const imports = ['fmt'];
  const names = new Set(body.match(/\b[a-z]+(?=\.)/g));
  for (const path of ['context', 'encoding/json', 'io', 'net', 'os', 'reflect', 'runtime', 'strconv', 'strings', 'sync', 'time']) {
    if (names.has(path.split('/').at(-1))) imports.push(path);
  }
  const packages = imports.length === 1 ? '"fmt"' : '(\n' + imports.sort().map(p => '\t"' + p + '"').join('\n') + '\n)';
  const main = 'func main() {\n\t// 调用本课函数，打印返回值。\n\tfmt.Println(' + courseStep(part) + '())\n}';
  return 'package main\n\nimport ' + packages + '\n\n' + body + '\n\n' + main + '\n';
}
