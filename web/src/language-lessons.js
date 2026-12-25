// 两门语言共用情境与读图顺序。每个代码片段旁边写清这一步的作用，测试会对照项目源码。
// scenes 每行依次是按钮、输入、中间过程、结果和说明。它们用来读执行过程，不在浏览器编译代码。
export const languageLessons = {
  types: {
    title: '同一件商品，为什么要用三种值？',
    intro: '文具店需要显示商品名、库存和能不能购买。名字是一段文字，库存要能做减法，是否有货只需回答真或假。类型规定了一个值可以怎样使用。',
    scenes: [
      ['名称', '笔记本', '当文字保存', 'name', '双引号里的内容是字符串。即使写成 "005"，它也保留开头的两个零。'],
      ['库存', '5 本', '只存整数 5', 'stock', '单位“本”留给页面显示。程序保存整数，才能直接做减法。'],
      ['有货吗', 'stock 是 5', '比较 5 > 0', 'true', '布尔值只有 true 和 false。把库存改成 0 再做比较，会得到 false。'],
    ],
    go: [
      ['name := "笔记本"', '在函数里用 := 声明新变量，Go 根据右边的文字推断类型为 string。'],
      ['stock := 5', '这里推断为整数 int。数字外面没有引号。'],
      ['available := stock > 0', '先比较再保存。available 的类型是 bool。'],
      ['fmt.Println(name, stock, available)', '把三个值打印在同一行，逗号分开传入的值。'],
    ],
    java: [
      ['String name = "笔记本";', 'String 表示字符串，首字母大写。name 是变量名。'],
      ['int stock = 5;', 'int 是整数类型。一个等号表示把右边的值放进左边的变量。'],
      ['boolean available = stock > 0;', '先比较，再把结果 true 存入布尔变量 available。'],
      ['System.out.println(name + " " + stock + " " + available);', '这里从字符串开始，+ 把各部分拼成文字。" " 表示中间放一个空格。'],
    ],
    note: '程序显示“笔记本 5 true”。available 记下的是计算那一刻的结果。以后只改 stock，之前保存的布尔值不会自动跟着变。',
  },
  branch: {
    title: '有货和售罄，程序怎么选一句话？',
    intro: '把“库存大于 0”算出的结果交给 if。条件为真就进入第一组大括号，为假就进入 else 后面的那一组。切换库存，看哪句话会被打印。',
    scenes: [
      ['库存 5', '5 > 0', 'true · 走 if', '有货', '打印“有货”后跳过 else，继续执行整段分支后面的代码。'],
      ['库存 0', '0 > 0', 'false · 走 else', '已售罄', '0 和 0 相等，条件要求严格大于，所以只打印“已售罄”。'],
    ],
    go: [
      ['if available {', 'if 后写条件。这里直接使用上一步算好的布尔值。'],
      ['    fmt.Println("有货")', '条件为真时执行。'],
      ['} else {', '前一段结束。如果条件为假，改走下面这一段。'],
      ['    fmt.Println("已售罄")\n}', '打印后结束这整个判断。'],
    ],
    java: [
      ['if (available) {', 'Java 把条件放在圆括号里。available 是前面算好的布尔值。'],
      ['    System.out.println("有货");', '条件为真时执行。分号结束打印语句。'],
      ['} else {', '否则，跳到下面这一组。'],
      ['    System.out.println("已售罄");\n}', '条件为假才打印这句。最后一个大括号结束分支。'],
    ],
    note: '有货只能说明至少还有一件。顾客想买 6 本时，即使页面显示有货，也可能不够这一次购买。',
  },
  method: {
    title: '把“够不够卖”写成一条可复用的规则',
    intro: '顾客报出想买的数量，店员核对库存。把这两项当输入，把“能买”或“不能买”当返回值。小程序给这个操作取名 canBuy，意思是能否购买。',
    scenes: [
      ['买 2 本', 'canBuy(5, 2)', '2 > 0 且 5 ≥ 2', 'true', '第一个输入 5 交给 stock，第二个输入 2 交给 quantity。两个条件都成立。'],
      ['买 6 本', 'canBuy(5, 6)', '5 ≥ 6 不成立', 'false', '购买数量是正数，但库存不够。判断结束时库存仍是 5。'],
      ['买 0 本', 'canBuy(5, 0)', '0 > 0 不成立', 'false', '&& 左边已经为假，右边不必再算。这叫短路求值。'],
    ],
    go: [
      ['func canBuy(stock, quantity int) bool {', 'func 定义函数。两个参数都是 int，可以合写。括号后的 bool 是交回的结果类型。'],
      ['    return quantity > 0 && stock >= quantity\n}', 'return 把结果交回调用处。&& 表示左右两边必须都为真。'],
    ],
    java: [
      ['static boolean canBuy(int stock, int quantity) {', '这是写在类里的方法。static 表示可以通过类调用，boolean 是结果类型。每个参数都要写类型。'],
      ['    return quantity > 0 && stock >= quantity;\n}', '先检查数量为正，再检查库存至少等于数量。return 把判断结果交回调用处。'],
    ],
    note: '写下定义，程序就知道怎样做。调用 canBuy(5, 2) 才会真的算一次。return 负责交回结果，打印这件事由调用它的代码负责。',
  },
  product: {
    title: '让名字和库存始终跟着同一件商品',
    intro: '如果笔记本和铅笔各自都有名称和库存，把它们散放在几个变量里很容易弄混。我们定义 Product，把编号、名称和库存组合成一份有结构的数据。',
    scenes: [
      ['笔记本', '商品 1', '笔记本', '库存 5', 'book 和 pen 使用相同的字段，但各自拥有一组值。读取 book 的库存只会得到 5。'],
      ['铅笔', '商品 2', '铅笔', '库存 0', '铅笔是一个确实存在的商品。库存字段等于 0，仍能读到名字和编号。'],
    ],
    go: [
      ['type Product struct {\n    ID    int\n    Name  string\n    Stock int\n}', 'type 为类型命名，struct 把三个字段放在一起。先写字段名，再写类型。'],
      ['book := Product{ID: 1, Name: name, Stock: stock}', '回到 main，用前面两个变量的值填好商品。冒号左边是字段名，右边是具体值。'],
      ['pen := Product{ID: 2, Name: "铅笔", Stock: 0}', '再创建一份独立的值。用 pen.Stock 读这一份的库存。'],
    ],
    java: [
      ['record Product(int id, String name, int stock) {}', 'record 是一种简洁的数据类。圆括号里列出组成部分，Java 会生成 id()、name()、stock() 等读取方法。'],
      ['Product book = new Product(1, name, stock);', '在 main 里用 new 创建一个对象。按上面声明的顺序传值。book 保存指向这个对象的引用。'],
      ['Product pen = new Product(2, "铅笔", 0);', '再创建一个对象。用 pen.stock() 调用读取库存的方法，得到 0。'],
    ],
    note: 'Product 说明每份商品有哪些字段，book 和 pen 是按这个定义创建的具体商品。它们现在都只在程序内存里，尚未存入数据库。',
  },
  loop: {
    title: '两种商品一共有多少件？',
    intro: '把两件商品按顺序排好，准备一个记总数的变量 total。循环让同一段加法对每种商品执行一次。跟着下面三步看 total 的变化。',
    scenes: [
      ['开始', '两种商品', '还没取出', 'total = 0', '先把总数设成 0。两种商品指记录数，库存合计还要逐行相加。'],
      ['第 1 次', '笔记本', '0 + 5', 'total = 5', '这一轮 item 是笔记本。加上它的库存，再把新总数写回 total。'],
      ['第 2 次', '铅笔', '5 + 0', 'total = 5', '这一轮 item 换成铅笔。加上 0，结果仍是 5。列表走完，循环结束。'],
    ],
    go: [
      ['items := []Product{book, pen}', '[]Product 表示一段按顺序放商品的切片。items[0] 是第一件商品。'],
      ['total := 0', '只在循环开始前清零一次。'],
      ['for _, item := range items {', 'range 依次取出位置和商品。下划线表示不需要位置，item 保存本轮取出的商品值。'],
      ['    total += item.Stock\n}', '相当于 total = total + item.Stock，更新的是总数。'],
    ],
    java: [
      ['List<Product> items = List.of(book, pen);', 'List 是有顺序的列表，尖括号说明里面放 Product。List.of 在这里创建包含两个商品的不可修改列表。'],
      ['int total = 0;', '循环前只初始化一次，保留每轮累加的结果。'],
      ['for (Product item : items) {', '从冒号右边的列表逐个取出对象，左边的 item 表示当前这一件。'],
      ['    total += item.stock();\n}', '读当前商品的库存，加到 total 上。下一轮会用刚算出的新总数。'],
    ],
    note: '两个商品记录的库存合计为 5 件。两个数字回答的问题不同。只想知道 2 号商品还有几支时，可以直接按编号查询。',
  },
  lookup: {
    title: '输入编号就能找到商品吗？',
    intro: '映射表 Map 把一个键对应到一个值。这里用商品编号当键，整份商品当值。像查通讯录，先找有没有这个人，再读电话号码。',
    scenes: [
      ['编号 1', '键 1', '找到笔记本', '库存 5', '找到商品后，才读取它的库存字段。'],
      ['编号 2', '键 2', '找到铅笔', '库存 0', '查到了这个键，库存恰好为零，可以告诉顾客“铅笔卖完了”。'],
      ['编号 999', '键 999', '没有这个键', '未找到', '缺少商品记录时没有可靠的库存数字。程序提前返回，避免继续读库存。'],
    ],
    go: [
      ['catalog := map[int]Product{1: book, 2: pen}', '在 main 创建映射表。方括号中是键的类型，后面的 Product 是值的类型。'],
      ['item, ok := catalog[id]', '在 describe 函数中按编号取值。第二个结果 ok 告诉我们这个键是否存在。'],
      ['if !ok {\n    return "没有这件商品"\n}', '! 表示取反。没有键时，item 是各字段都取零值的商品，不能只看 Stock。'],
      ['return fmt.Sprintf("%s，库存 %d", item.Name, item.Stock)', '%s 放名称，%d 放整数。Sprintf 拼成一段文字并返回给调用者。'],
    ],
    java: [
      ['Map<Integer, Product> catalog = Map.of(1, book, 2, pen);', '在 main 创建映射表。Integer 是整数的包装类型，Product 是值的类型。Map.of 按键、值交替接收。'],
      ['Product item = catalog.get(id);', '在 describe 方法中按编号取商品。本例使用的 Map.of 不接受空值。'],
      ['if (item == null) {\n    return "没有这件商品";\n}', 'null 表示这里没有指向商品对象。先判断再读取，避免对空引用调用方法。'],
      ['return item.name() + "，库存 " + item.stock();', '到这里一定有商品对象。调用两个读取方法，拼出给店员看的文字。'],
    ],
    note: '这个映射表只在当前进程里。换成数据库，查询有一行且库存是 0，和查询结果有 0 行，也需要分开处理。',
  },
  error: {
    title: '顾客输入 abc，为什么连商品表都不用查？',
    intro: '从网址拿到的编号最初是文字。程序先把它转成整数，再检查是否为正，最后才去找商品。这里回到 describe 的开头，看上一步的 id 从哪里来。',
    scenes: [
      ['输入 1', '"1"', '转成整数 1', '继续查询', '转换成功，而且大于 0，接下来用数字 1 查商品。'],
      ['输入 abc', '"abc"', '无法转成整数', '格式不对', '转换没有成功。程序在查商品之前就交回提示。'],
      ['输入 0', '"0"', '能转换但不为正', '格式不对', '能得到整数并不保证符合商店规则。我们只接受正数编号。'],
    ],
    go: [
      ['id, err := strconv.Atoi(text)', 'Atoi 尝试把文字转成 int。它交回两个结果，第二个是错误信息。'],
      ['if err != nil || id <= 0 {', 'nil 在这里表示没有错误。!= 表示不等于，|| 表示任意一边成立就走下面的分支。'],
      ['    return "编号格式不对"\n}', '遇到错误就提前结束 describe。成功时继续查映射表。'],
    ],
    java: [
      ['int id;', '先声明一个局部整数变量，只有转换成功才给它赋值。'],
      ['try {\n    id = Integer.parseInt(text);', 'try 包住可能失败的转换。能读出整数就继续，不会执行 catch。'],
      ['} catch (NumberFormatException error) {\n    return "编号格式不对";\n}', '不能转换时产生数字格式异常。catch 接住这个异常，交回提示。'],
      ['if (id <= 0) {\n    return "编号格式不对";\n}', '已经读出了整数，再检查是否满足正数规则。'],
    ],
    note: 'abc 是输入格式问题，999 是格式正确但没有对应商品。写接口时通常把前一种映射到 400，后一种映射到 404。',
  },
  http: {
    title: '从终端的一行文字到网页的一次请求',
    intro: '现在打开项目里的订单服务。下面摘录真实的查询处理代码。这个入门服务启动时只登记了编号 1 的 Notebook，和前面有两种商品的小程序分开运行。',
    scenes: [
      ['查 1 号', '/products/1', '找到商品', '200 · 成功', '后端把商品写成 JSON。网页从 stock 字段读到 5，才能显示“还剩 5 本”。'],
      ['查 999 号', '/products/999', '找不到记录', '404 · 未找到', '999 可以转换成数字，但店里没有登记它。不能直接把这个结果当成已售罄。'],
      ['输错编号', '/products/abc', '转换失败', '400 · 输入有误', '程序没有用 abc 去查库存。先检查输入，再决定是否需要访问数据。'],
    ],
    go: [
      ['id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)', '从请求路径取出编号文字，按十进制转成 64 位整数。'],
      ['if err != nil || id <= 0 {\n    writeError(w, http.StatusBadRequest, "invalid_id")\n    return\n}', '输入不合格时写回 400，结束本次处理。'],
      ['product, err := store.Product(r.Context(), id)', '把本次请求的上下文和商品号交给存储层。上下文可传递取消信号。'],
      ['writeResult(r.Context(), w, http.StatusOK, product, err)', '把商品和错误一起交给响应函数。没有错误才按 200 写出商品数据。'],
    ],
    java: [
      ['var parts = path.split("/", -1);', '按斜杠拆开路径。/products/1 拆成空文字、products 和 1 三段。下标从 0 开始。'],
      ['if (parts[1].equals("products")) {', '确认走的是商品路径。原文件在外层还检查了路径段数。'],
      ['    requireMethod(exchange, method, "GET");', '先确认请求方法是 GET。'],
      ['    write(exchange, 200, store.product(id(parts[2])));\n    return;\n}', '从里面往外读。先转编号，再查商品，成功才写 200。异常会由外层转成错误响应。'],
    ],
    note: '同一个查询接口也可以被 Agent 的查库存工具调用。模型提出要查的编号，程序负责校验和执行。工具要把查到的数值、未找到或输入错误分别传回去。',
  },
};
