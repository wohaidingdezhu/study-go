// 按请求的执行顺序读 Go，再打开每节的 Java 入口对照相同职责。
const http = 'go/order/http.go';
const store = 'go/order/store.go';
const server = 'java/src/main/java/study/OrderServer.java';
const memory = 'java/src/main/java/study/MemoryStore.java';
const nodes = [['browser', '网页'], ['server', 'HTTP 入口'], ['database', '订单存储']];

export const orders = {
  layers: {
    title: '买两本笔记本，代码从哪儿开始读？',
    meaning: '分层是按职责组织代码。接口层接收请求、解释输入、写回响应。业务规则决定这次购买能否成立。存储层负责读写库存和订单。先分清这三件事，读代码就知道去哪里找答案。',
    example: '网页发来 POST /orders，要求买 1 号商品 2 本。入门版使用内存，启动时有 5 本。登录课里的 101 号订单属于另一个独立实验，这里从第 1 笔新订单开始。',
    caption: '从一次点击走到库存 5 → 3', nodes,
    frames: [
      ['提交', 0, 1, '买 2 本', 'POST /orders', '库存 5', '浏览器发送商品号和数量。路由根据方法和路径找到创建订单的处理函数。'],
      ['交给存储', 1, 2, '等待响应', '整理成 Request', '核对余量', '先检查输入，再调用 Create。当前示例把库存判断和写入放在同一个方法里。'],
      ['写入', 2, 2, '仍在等待', '等待结果', '库存 3，订单 1', '在同一把锁保护下扣减库存并保存订单。只改页面显示的数字无法完成购买。'],
      ['返回', 1, 0, '看到订单 1', '201 Created', '库存仍是 3', 'HTTP 层把结果编码为 JSON。Location 响应头给出 /orders/1，刷新详情只需 GET 读取。'],
    ],
    source: http,
    code: [
      ['mux.HandleFunc("POST /orders", func(w http.ResponseWriter, r *http.Request) {', '读方法和路径，找到请求入口。'],
      ['value, created, err := store.Create(r.Context(), key, Request{ProductID: productID, Quantity: int(quantity)})', '交给存储处理，分别接收订单、是否新建以及错误。'],
      ['writeResult(r.Context(), w, status, value, err)', '根据成功或失败写回响应。'],
    ],
    java: { path: server, start: 'case "POST" -> create(exchange);', note: '先看 route 如何选择 create，再沿 store.create 进入 MemoryStore。Java 把订单和新建标记放在同一个 Creation 对象里。' },
    boundary: '分层和拆微服务是两件事。这个内存版只有一个进程，业务规则分布在请求校验和存储方法中。需要协调多种业务操作时，可以再把流程组织到服务层。',
    base: 'write', task: ['http', '跟着一次下单收发请求'],
  },
  middleware: {
    title: '点了一次重试，为什么有两条请求日志？',
    meaning: '中间件是一段包在请求处理函数外面的代码，能在处理前后完成公共工作。例如给请求编号、开始计时，再记录响应状态和耗时。这样每个接口都能留下同样格式的日志。',
    example: '小林发起购买，没等到回复又试了一次。可以给两次请求分别标记 r1、r2，同时保留同一个购买标记 lesson-1。这样既能找出两条日志，又能让后端识别同一笔购买。',
    caption: '请求进去一次，响应回来一次', nodes: [['browser', '客户端'], ['file', '日志中间件'], ['server', '处理函数']],
    frames: [
      ['编号', 0, 1, '请求 r1', '记录开始时间', '尚未执行', '请求头 X-Request-ID 用来关联日志。本例沿用格式合规的来访编号，缺失或格式不符时会生成一个。'],
      ['转交', 1, 2, '等待', '编号放入上下文', '执行下单', '中间件调用下一个处理函数。后续代码可以从本次请求的上下文里取到相同编号。'],
      ['记录', 2, 1, '收到响应', '记录状态和耗时', '已返回 201', '处理结束后，日志中包含请求路径、状态码、耗时和编号。查故障时先按编号缩小范围。'],
      ['重试', 0, 1, '新请求 r2', '又一条日志', '同一购买标记', '第二次请求独立计时。购买参数和幂等键未变，本例只扣一次库存。'],
    ],
    source: 'go/order/request_log.go',
    code: [
      ['id := r.Header.Get("X-Request-ID")', '尝试读取这次请求的编号。'],
      ['w.Header().Set("X-Request-ID", id)', '把最终采用的编号也交还给调用方。'],
      ['next.ServeHTTP(response, r.WithContext(ctx))', '把请求交给下游，调用返回后再记录日志。'],
    ],
    java: { path: server, start: 'long started = System.nanoTime();', note: 'handle 在调用 route 之前开始计时，在 finally 中记录结果。它与 Go 日志中间件承担了相似的职责。' },
    boundary: '请求编号服务于排查，调用方也可能重复使用它。幂等键用于防止重复写入，订单号标识已经创建的记录。不能用日志条数推断成交笔数。',
    base: 'operations', task: ['reliability', '继续看服务排查'],
  },
  validation: {
    title: '网页已经限制数量，后端为什么还要检查？',
    meaning: '输入校验分两步。先看格式，例如正文是不是 JSON、数量是不是整数。再看业务范围，例如商品号要为正、购买数量要在 1 到 100 之间。数据传输对象（DTO）把这次操作需要的字段整理在一起。',
    example: '库存是 5 本。如果后台任务直接传入 −2，简单地做减法就会算出 5 − (−2) = 7。下面对比四种输入，看哪一步阻止了这种错误。',
    caption: '每种情况都从库存 5 开始', nodes: [['file', '输入'], ['code', '校验规则'], ['database', '库存']],
    frames: [
      ['文字', 0, 1, 'quantity 为 "2"', '类型不对', '仍是 5', '引号里面的 2 是字符串。当前接口要求 JSON 数字，返回 400 invalid_order。'],
      ['负数', 0, 1, 'quantity 为 −2', '范围不对', '仍是 5', '负数符合整数类型，却不符合购买数量规则。即使后台程序直接调用，也要拒绝。'],
      ['买 6 本', 1, 2, 'quantity 为 6', '范围通过', '只有 5', '6 在允许范围内，但实际余量不够。这次返回 409 out_of_stock，库存保持不变。'],
      ['买 2 本', 1, 2, 'quantity 为 2', '范围通过', '5 → 3', '对于新的购买，数量合法且库存充足才可以创建订单。数量范围可以提前判断，库存要在实际写入时确认。'],
    ],
    source: store,
    code: [
      ['func ValidateOrder(productID, quantity int64) error {', 'HTTP、内存和 PostgreSQL 入口调用同一条范围规则。'],
      ['if productID < 1 || quantity < 1 || quantity > 100 {', '三个条件只要满足一个就拒绝。'],
      ['return ErrInvalidOrder', '返回能被上层识别的错误，不写订单。'],
    ],
    java: { path: memory, start: 'record Request(long productId, int quantity) {', note: 'Java 在 Request 的紧凑构造器里校验。创建无效对象会直接抛出 Rejected，后面的 store.create 不会运行。' },
    boundary: '只检查“库存大于等于购买数量”还不够，负数也可能满足这个条件。失败不应占用下次购买的订单号和重试标记。',
    base: 'write', practice: ['任选一条运行，直接调用业务代码，跳过网页和 HTTP。', '(cd go && go test ./order -run TestInvalidInputCannotChangeStock)\nmvn -f java/pom.xml -Dtest=MemoryStoreTest#invalidInputCannotChangeStock test', '测试先拒绝错误数量，再用同一个购买标记创建合法订单。Go 看到 ok，Java 看到 BUILD SUCCESS。'],
  },
  'store-interface': {
    title: '同一个下单接口，为什么可以换成数据库？',
    meaning: '存储接口约定调用方需要哪些操作，具体实现负责完成这些操作。依赖注入是让外部把所需对象传进来。本项目启动 Go 服务时，把内存实现或数据库实现交给同一个 HTTPServer。',
    example: '入门版把订单记在程序的内存里，重启就会丢失。进阶版用 PostgreSQL 保存订单。两个版本能接收同样的 POST /orders，写入和并发控制的方式不同。',
    caption: '看启动时选择谁，运行时调用谁', nodes: [['code', '启动代码'], ['server', 'HTTP 层'], ['database', '存储实现']],
    frames: [
      ['约定', 1, 2, '准备启动', '只依赖 Store', '提供 Create', 'HTTP 层需要创建订单等能力，不用知道下层怎样保存一条记录。'],
      ['内存版', 0, 1, '传入 MemoryStore', '监听 8080', '进程内存', 'go/cmd/orders/main.go 创建内存存储，传给 HTTPServer。同一实例内靠互斥锁协调。'],
      ['数据库版', 0, 1, '传入 orderStore', '复用处理函数', 'PostgreSQL', 'labs/stack/main.go 先准备连接池，再装配数据库版存储。进阶版还会遇到网络超时、事务回滚等问题。'],
      ['写入', 1, 2, '无需重新选', '调用 Create', '执行选定实现', '具体实现已经在启动时确定。两种实现都必须检查数量、处理重试，并区分新建和重复请求。'],
    ],
    source: store,
    code: [
      ['type Store interface {', '列出 HTTP 层要使用的操作。'],
      ['Create(context.Context, string, Request) (Order, bool, error)', '签名约定输入和返回值，没指定数据库。'],
      ['func NewMemoryStore() *MemoryStore {', '为入门版创建独立的内存状态。'],
    ],
    java: { path: server, start: 'private final MemoryStore store = new MemoryStore();', note: 'Java 入门版直接创建了具体存储。改用别的实现需要调整依赖。可以再对照 Spring 课中通过构造器传入服务的写法。' },
    boundary: '方法签名相同，不能自动保证行为相同。内存锁只管当前实例。多实例一起扣库存需要共享数据库的事务、约束和条件更新。',
    base: 'storage', task: ['database', '看条件更新如何防止超卖'],
  },
  'order-flow': {
    title: '订单只建了一笔，为什么有 7 次请求？',
    meaning: '接口契约约定输入、响应状态、响应正文和数据变化。一次购买可能涉及创建、查详情和重试。检查请求有没有成功，需要同时看服务返回了什么、最终写进去了什么。',
    example: '下面从库存 5 本开始。先提交错误数量，再成功买走 2 本。接着查单、重试、改数量、尝试另一笔购买，最后查一笔不存在的订单。每步承接上一步的数据。',
    caption: '先看三类结果，再逐步回放', nodes,
    frames: [
      ['新建', 1, 0, '201', 'Location 地址', '库存 5 → 3', '创建成功返回订单 1。Location 告诉页面以后可以去哪里查询。'],
      ['读取或重试', 1, 0, '200', '返回订单 1', '仍是 3', 'GET 读取详情，或者用原购买标记和原参数重试 POST，都可以得到原订单。'],
      ['购买冲突', 1, 0, '409', '看错误字段', '仍是 3', '沿用购买标记却改了数量，返回 idempotency_conflict。换新标记买 4 本时库存不够，返回 out_of_stock。处理方式取决于业务错误码。'],
    ],
    source: http,
    code: [
      ['func writeResult(ctx context.Context, w http.ResponseWriter, status int, value any, err error) {', '统一把处理结果转换为 HTTP 响应。'],
      ['writeError(w, http.StatusConflict, "out_of_stock")', '当前库存不足，提示用户重新确认余量。'],
      ['writeError(w, http.StatusConflict, "idempotency_conflict")', '同一购买标记与原参数不符，先核实原订单。'],
    ],
    java: { path: server, start: '} catch (MemoryStore.Rejected rejected) {', note: '业务代码抛出的 Rejected 会在这里转换为状态码和 JSON。再去 MemoryStore 看抛出错误的具体条件。' },
    boundary: '这是经过 Go 和 Java 内存接口测试核对的固定回放。切换步骤只查看对应时刻，不会真的下单。测试还会额外读取库存与列表，不计入图中的 7 步。',
    base: 'retry',
    practice: ['可任选 Go 1.22+ 或 JDK 21 和 Maven。两条命令使用独立的测试数据，不改正在运行的服务。', "(cd go && go test -count=1 -v ./order -run '^TestOrderFlow$')\nmvn -f java/pom.xml -Dtest=OrderHttpTest#orderFlow test", 'Go 输出每一步的库存与订单数，末尾是 PASS。Java 自动核对同一组结果，最后看到 BUILD SUCCESS。首次下载依赖需要联网。'],
    task: ['idempotency', '亲手试一次订单重试'],
  },
};
