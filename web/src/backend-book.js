import { sqlSteps } from './sql-course.js';

// 章节按稳定的英文标识保存。调整顺序后，旧书签仍然指向同一节课。
export const chapters = [
  ['overview', '前端、后端与数据', []],
  ['service', '程序、进程与服务', ['electron-ipc']],
  ['address', '网络、地址与端口', []],
  ['http', '请求、响应与接口', ['http', 'read-product', 'agent-http-failures']],
  ['json', '读懂 JSON 数据', ['agent-http-decode']],
  ['go', 'Go 和变量', ['code-foundations']],
  ['function', '函数与条件判断', ['cart-check', 'agent-http-check']],
  ['handler', '处理函数与路由', []],
  ['code', 'Go 与 Java 查商品', ['stock']],
  ['storage', '内存与数据库', []],
  ['sql-start', '数据库与 SQL 入门', ['product-table']],
  ['sql', '主键、外键与表关联', ['pagination', 'spring-mysql']],
  ['write', '下单与参数校验', ['project']],
  ['transaction', '并发、锁与事务', ['database', 'concurrency']],
  ['retry', '超时、重试与幂等', ['idempotency', 'async-cancellation', 'agent-http-timeout']],
  ['cache', '缓存与数据过期', ['cache']],
  ['events', '消息队列', ['order-journey', 'messaging']],
  ['microservices', '单体与微服务', []],
  ['distributed', '分布式系统', []],
  ['operations', '部署与排查故障', ['reliability', 'agent-diagnosis']],
  ['model', '模型与上下文', ['agent-context', 'agent-model-baseline', 'agent-context-lab']],
  ['agent-intro', 'AI Agent 是什么', ['agent-loop', 'agent-runtime', 'agent-release']],
  ['agent', 'Agent 与后端工具', ['agent-stock-tool', 'agent-tool-policy', 'agent-evaluation', 'agent-runbook-edit', 'agent-http-request', 'agent-http-results', 'agent-call-id']],
].map(([id, title, tasks], index) => ({ id, title, tasks, number: index + 1 }));

export const bookmarkKey = 'study-go:backend-book:chapter';
// 从练习来读教材时只携带已知的课程编号，链接可以刷新，书签仍然只保存章节。
export const chapterForTask = taskId => chapters.find(item => item.tasks.includes(taskId));

export function chapterURL(id, from, at) {
  const query = new URLSearchParams();
  if (from && chapterForTask(from)) query.set('from', from);
  if (id === 'sql-start' && at && at !== 'table' && sqlSteps.some(([key]) => key === at)) query.set('at', at);
  return '#/basics/' + id + (query.toString() ? '?' + query : '');
}
export function lastChapter() {
  try {
    const [id, at] = (localStorage.getItem(bookmarkKey) || '').split('/');
    const chapter = chapters.find(item => item.id === id) ?? chapters[0];
    return id === 'sql-start' && at ? { ...chapter, at } : chapter;
  } catch {
    return chapters[0];
  }
}
