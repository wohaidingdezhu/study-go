import { sections } from './glossary.js';

// 用稳定的课程编号关联概念。复习题继续保留原来的评分规则，只有上课时展示解释。
const topics = {
  'read-product': '响应', 'product-table': '表', 'order-journey': '事件',
  stock: '映射表', 'cart-check': '函数', http: '接口',
  'electron-ipc': '进程间通信', 'code-foundations': '变量', idempotency: '幂等',
  concurrency: '互斥锁', database: '事务', pagination: '分页游标',
  'spring-mysql': '关系数据库', cache: '缓存', messaging: '消息队列',
  'async-cancellation': '超时', reliability: '请求编号', project: '参数校验',
  'agent-loop': '执行器', 'agent-context': '返回条数上限', 'agent-evaluation': '证据',
  'agent-stock-tool': '工具', 'agent-runbook-edit': '关键词检索', 'agent-runtime': '检查点',
  'agent-release': '版本固定', 'agent-tool-policy': '工具权限', 'agent-context-lab': '输入预算',
  'agent-model-baseline': '基线', 'agent-http-request': '模型接口', 'agent-http-results': '工具结果回填',
  'agent-http-failures': '状态码', 'agent-http-check': '断言', 'agent-diagnosis': '追踪',
  'agent-call-id': '调用编号', 'agent-http-decode': '解析', 'agent-http-timeout': '超时',
};

const byName = new Map(sections.flatMap(section => section.terms.map(term => [term[0], term])));
export function practiceConcept(taskId) {
  return byName.get(topics[taskId]);
}
