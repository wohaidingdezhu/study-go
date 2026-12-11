// 顺序也是首页推荐下一课的依据。复用原课程编号，旧笔记和复习卡会继续生效。
export const agentLessons = [
  ['agent-loop', '跟着助手查一次手册', '说出谁提出工具调用、谁执行、谁读取结果。'],
  ['agent-context', '找出助手漏掉了哪份手册', '换一次检索上限，找出少了哪条资料。'],
  ['agent-evaluation', '核对回答是否有依据', '用同一份手册，分清有依据、说反了和证据不足的回答。'],
  ['agent-stock-tool', '动手写一个 Go 库存工具', '让助手区分卖光和查无商品，再用四个测试核对工具与回答。'],
  ['agent-runbook-edit', '给助手补一条手册', '用同一问题复跑，检查新增引用，再用一个无关问题验证。'],
  ['agent-runtime', '让中断的任务接着跑', '用本机实验验证任务恢复，核对恢复前后的记录。'],
  ['agent-release', '发布、回滚并复盘', '比较一次发布和一次回滚，解释旧任务用哪个版本。'],
];

export function nextAgentLesson(tasks) {
  return agentLessons.find(([id]) => tasks.some(task => task.id === id && !task.note));
}
