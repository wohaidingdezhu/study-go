// 首页只需要知道目录和跳转地址。示例、逐行说明、运行方法在打开专题后才加载。
export const groups = [
  { id: 'agent', title: 'AI Agent', intro: '从顾客提问到工具返回，再到中断后继续。', related: ['model', 'agent-intro', 'agent'], topics: [
    ['model-call', '模型调用', 'Model API · LLM'],
    ['tool-call', '工具调用与授权', 'Tool calling'],
    ['agent-approval', '写工具与人工确认', 'Human in the loop · Tool approval'],
    ['rag', 'RAG 检索增强生成', 'RAG · Retrieval augmented generation'],
    ['mcp', 'MCP 工具发现与调用', 'MCP · Model Context Protocol'],
    ['memory', '短期与长期记忆', 'Memory · Context'],
    ['runtime', '执行与恢复', 'Agent runtime · Checkpoint'],
  ] },
  { id: 'shop', title: 'AI 全栈实战', intro: '用五节课做一个文具店助手。浏览器先看图解，本机再跑同一个项目。', related: [], topics: [
    ['shop-model', '两轮模型请求', 'LLM · Messages · Ollama'],
    ['shop-stream', '流式回答与停止', 'SSE · Delta · AbortController'],
    ['shop-tool', '函数调用与查库存', 'Function calling · Tool schema'],
    ['shop-rag', '手册分段与向量检索', 'RAG · Embedding · Cosine similarity'],
    ['shop-ship', '评估与项目交付', 'Evaluation · Regression test · Build'],
  ] },
  { id: 'orders', title: '一笔订单的后端代码', intro: '从买 2 本笔记本开始，顺着调用顺序读 Go 和 Java。', related: ['write', 'retry'], topics: [
    ['layers', '后端分层', 'Handler · Service · Store'],
    ['middleware', '日志中间件', 'Middleware · Request ID'],
    ['validation', '业务校验与数据传输对象', 'Validation · DTO'],
    ['store-interface', '存储接口与依赖注入', 'Store · Dependency injection'],
    ['order-flow', '接口契约与错误响应', 'API contract · Error code'],
    ['order-state', '订单状态机与库存回补', 'State machine · Conditional update'],
    ['order-transaction', '事务回滚与并发取消', 'Rollback · Read committed'],
  ] },
  { id: 'access', title: '登录、权限与跨域', intro: '同一笔订单，为什么有人看得到，有人看不到？', related: ['http', 'address', 'json'], topics: [
    ['login', '登录与身份认证', 'Login · Authentication'],
    ['session', 'Cookie 与会话', 'Cookie · Session · HttpOnly'],
    ['permissions', '权限与角色', 'Authorization · RBAC · 401 · 403'],
    ['jwt', 'JWT 令牌', 'JSON Web Token · Bearer'],
    ['cors', '跨域与预检', 'CORS · Origin · OPTIONS'],
  ] },
  { id: 'java', title: 'Java', intro: '先组织商品数据，再看 Spring Boot 怎样接住请求。', related: ['java', 'code'], topics: [
    ['objects', '面向对象与封装', 'OOP · Encapsulation'],
    ['inheritance', '继承与重写', 'Inheritance · Override'],
    ['polymorphism', '多态与接口', 'Polymorphism · Interface'],
    ['generics', '泛型和集合', 'Generics · List · Map · Set'],
    ['jvm', 'JVM 与内存', 'JVM · Heap · Stack · GC'],
    ['spring', 'Spring Boot 请求链路', 'Spring Boot · Controller · DI'],
  ] },
  { id: 'go', title: 'Go', intro: '看清数据由谁修改，并发任务怎样交付和停止。', related: ['go', 'function', 'handler'], topics: [
    ['pointer', '值和指针', 'Pointer'],
    ['interface', '隐式接口', 'Go interface'],
    ['goroutine', 'Goroutine 并发任务', 'Goroutine'],
    ['channel', 'Channel 通道与阻塞', 'Channel'],
    ['context', 'Context 超时与取消', 'Context · Deadline'],
    ['gin', 'Gin 路由与响应', 'Gin · Router'],
  ] },
  { id: 'database', title: '数据库', intro: '用 PostgreSQL 看查询、同时下单与库存变化。', related: ['storage', 'sql-start', 'sql', 'transaction'], topics: [
    ['index', 'B 树与复合索引', 'B-tree · Index · EXPLAIN'],
    ['mvcc', 'MVCC 多版本并发控制', 'MVCC · Snapshot'],
    ['isolation', '事务隔离级别', 'Transaction isolation'],
    ['locking', '行锁与条件更新', 'Row lock · UPDATE'],
  ] },
  { id: 'systems', title: '后端架构', intro: '沿订单追到缓存、事件和最后一条通知。', related: ['microservices', 'distributed', 'cache', 'events', 'operations'], topics: [
    ['split', '微服务拆分', 'Microservices · Service boundary'],
    ['consistency', '分布式一致性', 'Eventual consistency · Outbox'],
    ['cache-read', '缓存更新与旧读', 'Cache aside · TTL'],
    ['queue', '消息投递与去重', 'Message queue · RabbitMQ · ACK'],
  ] },
];

export const advancedSteps = [['overview', '选择一个专题'], ...groups.flatMap(group =>
  group.topics.map(([id, title]) => [id, group.title + ' · ' + title]))];
export const groupForStep = step => groups.find(group => group.topics.some(([id]) => step === id));
