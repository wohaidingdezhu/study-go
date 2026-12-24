// 章节按稳定的英文标识保存。调整顺序后，旧书签仍然指向同一节课。
export const chapters = [
  ['overview', '前端、后端与数据', ['read-product']],
  ['service', '程序、进程与服务', []],
  ['address', '网络、地址与端口', []],
  ['http', '请求、响应与接口', ['http', 'electron-ipc']],
  ['json', '读懂 JSON 数据', []],
  ['go', 'Go 和变量', ['code-foundations']],
  ['function', '函数与条件判断', ['cart-check']],
  ['handler', '处理函数与路由', []],
  ['code', 'Go 与 Java 查商品', ['stock']],
  ['storage', '内存与数据库', ['product-table']],
  ['sql', '表、主键与 SQL', ['pagination', 'spring-mysql']],
  ['write', '下单与参数校验', ['order-journey']],
  ['transaction', '并发、锁与事务', ['database', 'concurrency']],
  ['retry', '超时、重试与幂等', ['idempotency', 'async-cancellation']],
  ['cache', '缓存与数据过期', ['cache']],
  ['events', '消息队列', ['messaging']],
  ['microservices', '单体与微服务', []],
  ['distributed', '分布式系统', []],
  ['operations', '部署与排查故障', ['reliability', 'project']],
  ['model', '模型与上下文', ['agent-context', 'agent-model-baseline', 'agent-context-lab']],
  ['agent-intro', 'AI Agent 是什么', ['agent-loop']],
  ['agent', 'Agent 与后端工具', ['agent-stock-tool', 'agent-tool-policy']],
].map(([id, title, tasks], index) => ({ id, title, tasks, number: index + 1 }));

export const bookmarkKey = 'study-go:backend-book:chapter';
export const chapterURL = chapter => '#/basics/' + chapter.id;
export function lastChapter() {
  try {
    const id = localStorage.getItem(bookmarkKey);
    return chapters.find(chapter => chapter.id === id) ?? chapters[0];
  } catch {
    return chapters[0];
  }
}
