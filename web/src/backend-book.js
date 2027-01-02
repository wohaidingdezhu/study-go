import { advancedSteps } from './topics/catalog.js';
import { sqlSteps } from './sql-course.js';
import { validActions } from './order-life.js';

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
// 从练习来读教材时只携带已知的课程编号。书签只保存教材内的位置，避免下次误返旧练习。
export const chapterForTask = taskId => chapters.find(item => item.tasks.includes(taskId));

// 只把稳定的请求标识写入书签，避免调整顺序后错误地返回另一笔请求。
// 首屏不加载整份订单数据。测试会把此处的目录和双语言共用的样例逐项比对。
export const orderCases = ['invalid', 'created', 'lookup', 'replay', 'conflict', 'shortage', 'missing'];
function readingCase(id, step, caseId) {
  // 同一个 case 参数按章节验证，防止订单回放和 Go 改动示例串到一起。
  if (videoPart(id, step)) return caseId === 'change' ? caseId : null;
  if (id === 'advanced' && (step === 'order-state' || step === 'agent-approval')) {
    return typeof caseId === 'string' && validActions(caseId.split('.'), step === 'agent-approval') ? caseId : null;
  }
  return id === 'advanced' && step === 'order-flow' && orderCases.includes(caseId) ? caseId : null;
}

// 分集位置单独保存，跳去读 Java 或 SQL 不会抹掉上次看到的集数。
export const videoBookmark = 'study-go:go-course:part';
export function lastVideoPosition() {
  try {
    const [step, selected] = (localStorage.getItem(videoBookmark) || '').split('/');
    if (videoPart('go', step)) return { step, caseId: readingCase('go', step, selected) };
  } catch { /* 隐私模式下仍可直接打开第一集。 */ }
  return { step: 'p01', caseId: null };
}

// 分集是 Go 章节的另一条阅读路径。保持原来的九步位置和 Java 对照不变。
export function videoPart(id, at) {
  return id === 'go' && /^p(0[1-9]|[12][0-9]|3[0-4])$/.test(at) ? Number(at.slice(1)) : null;
}
export function chapterURL(id, from, at, caseId) {
  const query = new URLSearchParams();
  if (from && chapterForTask(from)) query.set('from', from);
  if (videoPart(id, at) || (id === 'go' && at === 'start') || tracks.get(id)?.some(([key], i) => i > 0 && key === at)) query.set('at', at);
  if (readingCase(id, at, caseId)) query.set('case', caseId);
  return '#/basics/' + id + (query.toString() ? '?' + query : '');
}

// 直达 Go 时接着上次的代码读。章节目录、语言对照和练习来源仍可明确打开旧教材。
export function goStart(from) {
  const { step, caseId } = lastVideoPosition();
  return chapterURL('go', from, step, caseId);
}
// 教材 → 讲义 → 源码共用同一种来源格式。旧链接可以只带章节或小节。
export function bookOrigin(id, step, caseId) {
  return ['basics-' + id, step, readingCase(id, step, caseId)].filter(Boolean).join('/');
}

export function bookReturn(source, practice) {
  const [origin, step, caseId] = (source || '').split('/');
  const chapter = chapters.find(item => origin === 'basics-' + item.id);
  if (!chapter) return null;
  if (chapter.id === 'advanced' && step === 'order-state') {
    return [chapterURL(chapter.id, practice, step, caseId), '回到订单状态实验'];
  }
  if (chapter.id === 'advanced' && step === 'agent-approval') {
    return [chapterURL(chapter.id, practice, step, caseId), '回到助手确认实验'];
  }
  const number = orderCases.indexOf(readingCase(chapter.id, step, caseId)) + 1;
  const part = videoPart(chapter.id, step);
  if (part) return [chapterURL(chapter.id, practice, step, caseId), '回到 Go 跟学 · 第 ' + part + ' 集'];
  const label = number ? '回到订单回放 · 第 ' + number + ' 步' : '回到第 ' + chapter.number + ' 章 · ' + chapter.title;
  return [chapterURL(chapter.id, practice, step || (chapter.id === 'go' ? 'start' : null), caseId), label];
}

export function lastChapter() {
  try {
    const [id, at, caseId] = (localStorage.getItem(bookmarkKey) || '').split('/');
    const chapter = chapters.find(item => item.id === id) ?? chapters[0];
    if (!videoPart(id, at) && !tracks.get(id)?.some(([key]) => key === at)) return chapter;
    return { ...chapter, at, caseId: readingCase(id, at, caseId) };
  } catch {
    return chapters[0];
  }
}

// 页面、侧栏、上一节与下一节都用这一个阅读位置，让目录高亮与浏览器书签保持一致。
export function readingPosition({ detail, at, from, caseId }) {
  const chapter = detail ? chapters.find(item => item.id === detail) : lastChapter();
  const steps = tracks.get(chapter?.id);
  const index = Math.max(0, steps?.findIndex(([key]) => key === (detail ? at : chapter.at)) ?? 0);
  const part = videoPart(chapter?.id, detail ? at : chapter?.at);
  const step = part ? (detail ? at : chapter.at) : index ? steps[index][0] : null;
  const selected = readingCase(chapter?.id, step, detail ? caseId : chapter?.caseId);
  return { chapter, steps, index, step, part, caseId: selected, taskId: chapterForTask(from) ? from : null };
}
