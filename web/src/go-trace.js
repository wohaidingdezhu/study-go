// 每一步用代码片段定位，不写死行号。两个版本使用不同数据时，图解随之更新。
// 每个节点依次提供定位片段、短标题、点开后的一句注释。
export function traceSteps(lesson, program, changed) {
  const pick = (original, variant) => changed ? variant : original;
  const steps = [
    [['func main()', '进入 main', 'Go 先找到入口函数，再执行花括号里的语句。'],
     ['fmt.Println(', '打印文字', 'Println 打印双引号里的内容，最后换行。']],
    [['runtime.GOARCH', '读取架构名', 'GOARCH 是目标处理器的名称，例如 arm64。'],
     ['fmt.Printf(', pick('判断非空', '判断为空'), '空字符串写成 ""。!= 是不相等，== 是相等。']],
    [['stock :=', '库存 5', '用 := 创建名叫 stock 的变量，把 5 存进去。'],
     ['stock =', pick('5 − 2', '5 − 1'), '先算等号右边，再把新值存回左边的 stock。']],
    [['input :=', pick('输入 2', '输入 abc'), 'NewReader 把文字变成程序能读取的输入。'],
     ['fmt.Fscan(', '读取整数', 'Fscan 尝试把整数写进 count，读不到就返回错误。']],
    [['name :=', pick('铅笔', 'Go'), '一个中文字符和一个英文字母占的字节数可能不同。'],
     ['RuneCountInString', '数码点', 'len 统计字节数，RuneCountInString 统计 Unicode 码点数。']],
    [['shelf :=', '[5 0 8]', 'front 切片和 shelf 数组共用前两个格子。'],
     ['front[', pick('第一格 − 1', '第二格 + 1'), '下标从 0 开始。修改切片后，原数组也跟着变。']],
    [['count, found', pick('查 2 号', '查 999 号'), '第一个值是数量，第二个值 found 表示是否有这条记录。'],
     ['_, other', '再查 999 号', '下划线忽略数量，只留下表示是否找到的 other。']],
    [['stock, want', pick('买 6 本', '买 5 本'), '库存 stock 是 5，想买的数量由 want 表示。'],
     ['if want', '检查库存', '数量小于等于 0 或超过库存时，直接返回无法购买。']],
    [['tool :=', pick('stock', 'delete'), 'tool 存放要调用的工具名。'],
     ['switch tool', '匹配分支', '找到同名 case 就执行，没匹配到就走 default。']],
    [['range []int', pick('[5 0 8]', '[5 0]'), 'range 逐个取数，当前数字叫 n。'],
     ['total +=', '累加', 'total += n 等价于 total = total + n。']],
    [['range []int', '[0 5 2 9]', 'continue 跳过数量为 0 的这一轮。'],
     ['if len(picked)', pick('取前 2 个', '取前 3 个'), '每次加入一个数后检查长度，够了就用 break 退出循环。']],
    [['n, ok :=', pick('买 2 本', '买 6 本'), '把库存和购买量传给 remaining，接收两个返回值。'],
     ['if want', '检查数量', '能购买才扣库存，第二个返回值表示购买是否成功。']],
    [['deductCopy(stock)', pick('忽略返回值', '保存返回值'), '传值时函数只改副本，想保留新值要接住返回结果。'],
     ['deductAt(&stock)', '传入地址', '传入 stock 的地址，函数就能找到原变量并扣掉 2。']],
    [['func init()', '开店', '包初始化时先执行 init，设置最初的文字。'],
     ['log += " → 关店"', pick('延后关店', '立即关店'), '有 defer 时，关店这一步会等函数即将返回时才执行。']],
    [['type item struct', '定义商品', 'struct 把名称和库存放在同一个类型里。'],
     ['pen := item', pick('库存 2', '库存 0'), '花括号里的字段名决定每个值填在哪。']],
    [['p.restock(2)', '补货 2 本', '点号表示调用这件商品的 restock 方法。'],
     ['restock(n int)', pick('改原值', '改副本'), '接收者带 * 才能通过指针改到这件商品的原库存。']],
    [['Stock int', pick('有标签', '无标签'), '字段标签可以指定转成 JSON 时使用的键名。'],
     ['json.Marshal', '转成 JSON', 'Marshal 把结构体编码成字节，随后转成字符串。']],
    [['type productID', pick('新类型', '类型别名'), '加等号时，productID 和 int 是同一个类型。'],
     ['id := productID', '转换编号', '用 %T 打印转换前后的类型名。']],
    [['var store reader', pick('库存 5', '库存 0'), 'localStock 实现了接口需要的 ReadStock 方法。'],
     ['store.ReadStock()', '读取库存', '调用接口方法时，实际执行的是 localStock 的方法。']],
    [['group.Add(1)', '登记任务', '先登记一个任务，再用 go 启动它。'],
     ['group.Wait()', '等待结束', '任务退出时调用 Done，Wait 返回后就能读取结果。']],
    [['count <-', pick('发送 5', '发送 3'), '箭头指向通道 count，表示把数字发送进去。'],
     ['n := <-count', '接收', '箭头从 count 指向外面，取出数字交给 n。']],
    [['context.WithTimeout', '等 10 毫秒', '用带截止时间的上下文限制等待时长。'],
     ['case <-ctx.Done()', '触发超时', '没有人发来回复，到期时 Done 通道关闭。']],
    [['seen.LoadOrStore', pick('相同的键', '不同的键'), '已存在的键不会重复存入。'],
     ['seen.Range', '统计键数', '两个任务都结束后，再遍历所有键并计数。']],
    [['strconv.Atoi', pick('abc', '123'), 'Atoi 尝试把字符串变成整数。'],
     ['err != nil', '检查错误', '转换失败时进入错误分支，这里额外演示如何捕获 panic。']],
    [['name, _ := first', pick('库存、配送', '配送、库存'), '把字符串列表交给泛型函数。'],
     ['return values[0]', '取第一项', '下标 0 表示第一项，数字和字符串都能用这段代码。']],
    [['f.WriteString', '写入临时文件', '程序先准备一个临时文件，把内容写进去。'],
     ['os.ReadFile', '读回文字', 'ReadFile 读到字节，string 再把字节转成文字。']],
    [['f.WriteString', '写入 stock=5', '写完时当前位置在文件末尾。'],
     ['f.Seek', pick('从头读', '从第 7 字节读'), 'Seek 的位置从 0 开始，跳过前 6 个字节就只剩数字。']],
    [['got, ok :=', pick('5 − 2', '5 − 1'), '用 remaining 算出实际剩余数量。'],
     ['got != 3', '与 3 比较', '只改变输入，预期值仍然是 3，看看能否发现差异。']],
    [['reflect.ValueOf', pick('传地址', '传值'), '传地址再取出指向的值，才有机会改到原变量。'],
     ['field.CanSet()', '检查可写', '确认值可以修改、类型也匹配后才写入 3。']],
    [['index :=', pick('第 2 个字段', '第 1 个字段'), '字段编号从 0 开始。'],
     ['label :=', '读标签', '同一个下标同时定位字段说明和对应的值。']],
    [['reflect.ValueOf', pick('库存 5', '库存 3'), '用结构体表示要写入的一行数据。'],
     ['sql :=', '生成 SQL', '问号代表参数位置。这里只打印 SQL 和参数，不连接数据库。']],
    [['io.WriteString', pick('发送 stock=5', '发送 stock=0'), '本机一端发出文字后关闭连接。'],
     ['io.ReadAll', '接收字节', '另一端读到连接结束，再把收到的字节转成文字。']],
    [['path :=', pick('查 1 号', '查 999 号'), '用路径里的编号指定要查询的商品。'],
     ['mux.ServeHTTP', '匹配路径', '只注册了 1 号商品的路径，其他路径返回 404。']],
    [['target :=', '目标平台', '把目标系统和处理器名称拼在一起。'],
     ['if strings.HasPrefix', '检查名称', '检查斜杠两侧是否都有内容，再返回启动信息。']],
  ][lesson.part - 1];

  // 输出定位到实际执行的打印语句。第 4 课读入失败、第 33 课找不到商品会提前返回。
  const print = changed && (lesson.part === 4 || lesson.part === 33) ? 'fmt.Println('
    : [2, 4, 5, 33].includes(lesson.part) ? 'fmt.Printf(' : 'fmt.Println(';
  steps.push([print, changed ? lesson.change.output : lesson.output, '这行把结果打印到终端。下载当前文件，就可以在电脑上运行。']);
  const lines = program.split('\n');
  return steps.map(([anchor, title, note], index) => {
    const line = lines.findIndex(text => text.split('//')[0].includes(anchor));
    if (line < 0) throw Error('第 ' + lesson.part + ' 课缺少代码行 ' + anchor);
    return { label: ['起点', '处理', '预期输出'][index], title, note, line };
  });
}
