// 三段说明和网页的三次请求一一对应。每组摘录都来自项目实际使用的内存服务。
export const orderTraces = {
  invalid: {
    question: '数量填了 0。哪段代码最先拦下了这次请求？',
    choices: ['读取并校验请求正文', '保存订单并扣库存'], correct: '读取并校验请求正文',
    hint: '0 是合法的 JSON 数字，但这家店要求每次至少买 1 件。哪一步会检查这个条件？',
    answer: '处理请求时先检查数量范围。Go 调用共享校验函数，Java 构造 Request 时检查。0 小于 1，两边都在创建订单前停止。',
    go: ['go/order/store.go', 'quantity < 1 || quantity > 100', 'return ErrInvalidOrder'],
    java: ['java/src/main/java/study/MemoryStore.java', 'quantity < 1 || quantity > 100', 'throw new Rejected(400, "invalid_order");'],
    explanation: '先看小于号和大于号。两边的 || 都表示“或者”。只要数量越过任一边界，Go 返回错误，Java 抛出异常，再由各自的 HTTP 层回复 400。',
  },
  created: {
    question: '同样的接口，这次买 2 本。库存从 5 变成 3 发生在哪里？',
    choices: ['写入 Location 响应头', '存储层创建这笔新订单'], correct: '存储层创建这笔新订单',
    hint: 'Location 给浏览器一个查询地址。再想想，哪个步骤能修改商店保存的数据？',
    answer: '库存和订单都由存储层修改。创建成功后，HTTP 层才把订单地址放进响应头。',
    go: ['go/order/store.go', 's.product.Stock -= request.Quantity', 's.orders[value.ID] = value'],
    java: ['java/src/main/java/study/MemoryStore.java', 'product = new Product(product.id(), product.name(), product.stock() - request.quantity());', 'orders.put(order.id(), order);'],
    explanation: 'Go 的 -= 把现有库存减去购买数量。Java 用扣减后的数量构造新的商品记录。下一行都用订单编号保存订单。',
  },
  lookup: {
    question: '用 GET 打开订单地址时，后台要执行哪个动作？',
    choices: ['再次提交原来的购买数量', '按订单编号读取已有记录'], correct: '按订单编号读取已有记录',
    hint: '现在发给后台的是订单地址。路径最后的 1 能用来找哪一笔记录？',
    answer: 'HTTP 层把路径里的 1 解析成编号，交给存储层查询。查到以后返回原订单，库存仍是 3 本。',
    go: ['go/order/store.go', 'value, ok := s.orders[id]'],
    java: ['java/src/main/java/study/MemoryStore.java', 'var order = orders.get(id);'],
    explanation: 'Go 同时读出订单和是否找到的标记 ok。Java 的 get 按编号找订单，没找到时得到 null。这两行都只读取订单表。',
  },
};

// 用题目中的代码匹配源文件，源码前面增加注释时，链接仍能指向原来的判断。
// 从第一段向后找，避免把前一个校验分支里相同的错误回复也标出来。
export function locateOrderTrace(path, text, anchor) {
  const entry = Object.entries(orderTraces).find(([id]) => anchor === 'trace-' + id);
  if (!entry) return null;
  // 老书签指向 HTTP 文件。范围检查已下移，旧地址仍可看到调用校验的位置。
  const legacy = entry[0] === 'invalid' ? [
    ['go/order/http.go', 'ValidateOrder(productID, quantity) != nil', 'writeError(w, http.StatusBadRequest, "invalid_order")'],
    ['java/src/main/java/study/OrderServer.java', 'var result = store.create(key, new MemoryStore.Request('],
  ] : [];
  const excerpt = [entry[1].go, entry[1].java, ...legacy].find(([file]) => file === path);
  if (!excerpt) return null;
  const lines = text.split('\n');
  const start = lines.findIndex(line => line.includes(excerpt[1]));
  if (start < 0 || !excerpt.slice(1).every((piece, offset) => lines[start + offset]?.includes(piece))) return null;
  const explanation = legacy.includes(excerpt)
    ? '这里触发数量检查。进入本节新版源码对照可以看到 1 到 100 的具体判断。'
    : entry[1].explanation;
  return { start, end: start + excerpt.length - 1, explanation };
}
