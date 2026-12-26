import { advancedSteps } from './topics/catalog.js';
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
  ['java', 'Java 和第一个程序', []],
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
  ['advanced', '专题图解', []],
].map(([id, title, tasks], index) => ({ id, title, tasks, number: index + 1 }));

// Go 和 Java 的小节使用相同标识。同一条业务规则可以切换语言逐行对照。
export const languageNames = { go: 'Go', java: 'Java' };
export const languageSteps = [
  ['start', '第一段程序'], ['types', '数字、文字与真假'], ['branch', '条件与分支'],
  ['method', '参数和返回值'], ['product', '把信息放在一起'], ['loop', '遍历商品列表'],
  ['lookup', '按编号查找'], ['error', '处理不合法的输入'], ['http', '把结果交给网页'],
];
const tracks = new Map([['sql-start', sqlSteps], ['go', languageSteps], ['java', languageSteps], ['advanced', advancedSteps]]);

export const bookmarkKey = 'study-go:backend-book:chapter';
// 从练习来读教材时只携带已知的课程编号。书签只保存章节和小节，避免下次误返旧练习。
export const chapterForTask = taskId => chapters.find(item => item.tasks.includes(taskId));

export function chapterURL(id, from, at) {
  const query = new URLSearchParams();
  if (from && chapterForTask(from)) query.set('from', from);
  if (tracks.get(id)?.some(([key], i) => i > 0 && key === at)) query.set('at', at);
  return '#/basics/' + id + (query.toString() ? '?' + query : '');
}
export function lastChapter() {
  try {
    const [id, at] = (localStorage.getItem(bookmarkKey) || '').split('/');
    const chapter = chapters.find(item => item.id === id) ?? chapters[0];
    return tracks.get(id)?.some(([key]) => key === at) ? { ...chapter, at } : chapter;
  } catch {
    return chapters[0];
  }
}

// 页面、侧栏、上一节与下一节都用这一个阅读位置，让目录高亮与浏览器书签保持一致。
export function readingPosition({ detail, at, from }) {
  const chapter = detail ? chapters.find(item => item.id === detail) : lastChapter();
  const steps = tracks.get(chapter?.id);
  const index = Math.max(0, steps?.findIndex(([key]) => key === (detail ? at : chapter.at)) ?? 0);
  const step = index ? steps[index][0] : null;
  return { chapter, steps, index, step, taskId: chapterForTask(from) ? from : null };
}
