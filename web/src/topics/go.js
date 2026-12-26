const shapes = 'go/cmd/language-lab/main.go';
const cancel = 'go/cmd/cancellation-lab/main.go';
const languageRun = text => ['使用 Go 1.22 或以上版本。','(cd go && go run ./cmd/language-lab)',text];
const worker = [['server','主任务'],['queue','结果通道'],['chip','查询任务']];
const success = ['使用 Go 1.22 或以上版本。','(cd go && go run ./cmd/cancellation-lab -mode success)','先出现 stock=5，然后出现 worker cleanup: finished。换成 failure，结果是 dependency_failed，也会执行收尾。'];
export const go = {
  pointer: {
    title:'改了副本，为什么原库存有时也跟着变？',
    meaning:'指针是保存地址的值。& 取得变量的地址，* 放在类型前表示指针类型，放在指针表达式前表示读取它指向的位置。Go 赋值会复制值，复制一个地址后两边仍能找到同一处数据。',
    example:'原始库存结构体里只有一个整数 5。先复制整个结构体再减一，原库存没变。再取原变量的地址，通过指针减一，原库存变成了 4。',
    caption:'跟踪到底修改了哪一份库存',nodes:[['code','变量'],['sign','指向哪里'],['database','原库存']],
    frames:[
      ['复制值',0,1,'valueCopy','独立的副本','仍是 5','复制后两个变量各有自己的整数。副本从 5 减成 4，不影响原件。'],
      ['取地址',1,2,'shared','原变量地址','仍是 5','取地址只获得访问路径，没有改变数值。'],
      ['通过指针改',1,2,'shared.stock--','写入原变量','变成 4','访问结构体指针的字段时，Go 允许省略显式解引用。这里等价于 (*shared).stock--。'],
    ],
    source:shapes,code:[['valueCopy := original','复制结构体。'],['valueCopy.stock--','只改副本。'],['shared := &original','保存原变量的地址。'],['shared.stock--','沿地址找到原库存再减一。']],
    boundary:'结构体里如果还包含指针，复制结构体也会复制那些地址。不能由“复制了结构体”推断内部数据全部独立。使用指针前还要考虑它是否为 nil。',practice:languageRun('第一行 original=5 copy=4，第二行 original=4。接着看浅拷贝一行，两个切片中的指针仍指向同一份库存。'),
  },
  interface: {
    compare: ['polymorphism', '对照 Java 的 implements'],
    title:'调用方只会查库存，必须知道数据存在哪吗？',
    meaning:'接口约定一组方法。一个类型的方法集合满足约定，就可以作为这个接口使用，Go 无需显式写 implements。使用接口的代码只依赖需要的能力。',
    example:'收银台只想问“还有几件”。教学接口 stockReader 只约定 available() int。一个内存库存值只要有这个方法，就能交给读取方。',
    caption:'先约定能力，再传入具体值',nodes:[['server','调用者'],['code','接口'],['database','库存值']],
    frames:[
      ['约定',0,1,'只需要数量','available() int','实现待定','方法名、参数和返回值都要匹配。返回字符串的方法不能替代返回整数的方法。'],
      ['实现',2,1,'无需改动','满足约定','inventory','方法前面的接收者把方法绑定到 inventory 类型。'],
      ['调用',1,2,'请求数量','转给具体实现','读出 stock','接口值携带具体类型和具体值。运行时执行对应方法，返回那份库存的当前副本值。'],
    ],
    source:shapes,code:[['type stockReader interface {','声明调用方需要的能力。'],['available() int','没有参数，返回整数。'],['func (item inventory) available() int {','item 是值接收者，类型为 inventory。'],['var reader stockReader = original','编译时检查这个值能否满足接口。']],
    boundary:'这个接口只适合内存示例。连接数据库还可能超时或失败，真实接口通常要接收 context 并返回 error。若方法只定义在指针接收者上，能满足该接口的可能只有指针类型。',practice:languageRun('找到 interface stock 一行。它在前面几次修改之后运行，所以读取的是当时的库存。'),
  },
  goroutine: {
    title:'把查库存交给另一个任务，谁等它结束？',
    meaning:'goroutine 是由 Go 运行时调度的一段并发执行流程。go 后面跟一次函数调用，启动后当前流程可以继续执行。并发指任务的执行时间能重叠，是否真的同时占用多个核心取决于调度和资源。',
    example:'主任务派一个工作任务查询库存。查到数字是一件事，释放资源并结束又是一件事。小程序特意用两个信号把它们分开。',
    caption:'启动、交结果和收尾',nodes:worker,
    frames:[
      ['启动',2,2,'继续执行','空','开始查询','go func() 后面的函数体在新 goroutine 里执行，末尾的圆括号表示调用。'],
      ['交付',2,1,'准备接收','库存 5','即将返回','结果写入通道。主任务接到数值并不能证明工作任务的收尾代码已经完成。'],
      ['收尾',1,0,'等到结束','已取结果','关闭 finished','工作任务返回前执行 defer，关闭另一条 finished 通道。主任务等到该信号才退出。'],
    ],
    source:cancel,code:[['go func() {','启动一个工作任务。'],['defer close(finished)','注册退出时执行的通知。'],['results <- readStock(ctx, *mode)','先运行查询，再交出结果。'],['<-finished','等待收尾信号。']],
    boundary:'main 返回时整个程序就会退出，不会自动等待其他 goroutine。上线服务还要限制并发量，避免一次请求启动过多任务。',practice:success,task:['concurrency','继续看并发购买'],
  },
  channel: {
    title:'查询任务早一步完成，结果放在哪里？',
    meaning:'channel 是传递指定类型数据的通道。发送把值放进去，接收取出一个值。缓冲容量表示可以暂存多少个尚未被取走的值。不能继续时，当前 goroutine 会暂停等待，这叫阻塞。',
    example:'示例只有一个查询结果，容量为 1。工作任务可以先把结果放进去再返回。切换下图，对照接收者先到和发送者先到。',
    caption:'同一条通道，两种到达顺序',nodes:worker,
    frames:[
      ['先接收',0,1,'等结果','0 / 1','查询中','主任务试图读取空通道，必须等到发送者写入，或通道被关闭。'],
      ['先发送',2,1,'还没来取','1 / 1','已交付','如果发送者先到，缓冲有一个空位，可以写入并继续。再发一次就可能阻塞。'],
      ['取走',1,0,'拿到结果','0 / 1','可收尾','主任务拿走这个值后，通道里不再保留该值。另一个接收者不会自动收到一份副本。'],
    ],
    source:cancel,code:[['results := make(chan result, 1)','创建能暂存一个 result 的通道。'],['results <- readStock(ctx, *mode)','箭头朝通道，表示发送。'],['value := <-results','箭头从通道出来，表示接收。']],
    boundary:'容量为 0 时通常需要发送和接收双方都准备好。进程退出后内存中的通道不会保留消息，跨服务投递要考虑独立的消息系统。',practice:success,
  },
  context: {
    title:'顾客不等了，后台怎么知道可以停？',
    meaning:'context.Context 传递一次操作的截止时间、取消信号和请求范围的数据。调用者把同一份上下文沿调用链传下去，依赖代码主动观察信号并结束工作。',
    example:'查库存只愿意等 200 毫秒。正常查询约 20 毫秒，慢查询模拟 2 秒。使用 select 可以等待查询完成和取消信号中先到的那个。',
    caption:'同一份时间预算',nodes:[['server','调用方'],['chip','上下文'],['database','依赖操作']],
    frames:[
      ['设期限',0,1,'开始','200 毫秒','收到 ctx','期限从创建时计算。下游晚 50 毫秒才开始，就只剩大约 150 毫秒。'],
      ['正常',2,2,'收到结果','还没过期','20 毫秒结束','正常返回也要调用 cancel，释放相关计时资源。'],
      ['超时',1,2,'不再等待','Done 关闭','提前返回','慢查询主动等待 ctx.Done()。到期后返回 DeadlineExceeded，工作任务仍会收尾。'],
    ],
    source:cancel,code:[['ctx, cancel := context.WithTimeout(context.Background(), 200*time.Millisecond)','从父上下文派生出带期限的上下文。'],['defer cancel()','当前函数返回时释放资源。'],['case <-ctx.Done():','下游收到取消信号。'],['return result{err: ctx.Err()}','把超时或主动取消的原因交给调用者。']],
    boundary:'取消是协作式信号。下游忽略它就可能继续工作。调用方超时也不能证明远端下单失败，重试写请求必须考虑重复执行。',practice:['使用 Go 1.22 或以上版本。','(cd go && go run ./cmd/cancellation-lab -mode timeout)','看到 result: timeout，随后仍有 worker cleanup: finished。'],task:['async-cancellation','查看取消实验'],
  },
  gin: {
    title:'Gin 怎么知道要查哪件商品？',
    meaning:'Gin 是 Go 的 HTTP 框架。路由根据请求方法和路径选择处理函数。gin.Context 提供读取参数、写响应等能力。中间件是在处理函数前后执行的公共逻辑，例如统一记录日志。',
    example:'示例把 GET /products/:id 注册到路由表，冒号表示这段会变化。访问 /products/2，取出的编号先是文字 "2"，转成整数以后才能查库存表。',
    caption:'独立的 Gin 文具店示例',nodes:[['browser','浏览器'],['sign','Gin 路由'],['database','内存商品表']],
    frames:[
      ['查铅笔',1,2,'/products/2','编号 2','库存 0','查到商品，返回 200 和库存 0。这里用了有无记录的标志，避免把售罄与未找到混在一起。'],
      ['查空号',1,0,'404','没有记录','无 999 号','路径可以匹配，输入也能转换成数字，但没有这个商品。'],
      ['输入错误',1,0,'400','abc 转换失败','没有查询','先写错误响应，再 return，避免继续向同一请求写成功结果。'],
    ],
    source:'labs/gin-stock/main.go',code:[['r.GET("/products/:id", func(c *gin.Context) {','注册路径和处理函数。'],['id, err := strconv.Atoi(c.Param("id"))','按路径变量名取字符串并尝试转成整数。'],['count, found := stock[id]','分开取得库存与是否存在。'],['c.JSON(http.StatusOK, gin.H{"id": id, "stock": count})','将两个字段编码成 JSON 并返回 200。']],
    boundary:'gin.Context 和标准库的 context.Context 承担的工作不同。把请求取消信号交给数据库时通常传 c.Request.Context()。这里的 Gin 实验独立于原有 8080 订单服务。',
    practice:['使用 Go 1.26 或以上版本。首次下载依赖需要联网。','(cd labs/gin-stock && go test ./... && go run .)','测试通过后打开 http://127.0.0.1:8093/products/2，能看到 stock 为 0。把 2 换成 abc 或 999。用 Ctrl+C 停止。'],ref:['Gin 路径参数','https://gin-gonic.com/en/docs/routing/param-in-path/'],base:'handler',
  },
};
