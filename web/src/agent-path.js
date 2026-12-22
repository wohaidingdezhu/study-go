// 首页、全部课程和视频按同一个顺序取课。任务编号用于保存笔记，调整分组时不要改编号。
// 每节课依次存放任务编号、给初学者看的标题、今天可以验收的目标。
export const agentStages = [
  {
    label: '首周', title: '查手册、写工具、恢复与发布', guide: 'docs/agent-first-week.md',
    lessons: [
      ['agent-loop', '跟着助手查一次手册', '说出谁提出工具调用、谁执行、谁读取结果。'],
      ['agent-context', '找出助手漏掉了哪份手册', '换一次检索上限，找出少了哪条资料。'],
      ['agent-evaluation', '核对回答是否有依据', '用同一份手册，分清有依据、说反了和证据不足的回答。'],
      ['agent-stock-tool', '动手写一个 Go 库存工具', '让助手区分卖光和查无商品，再用四个测试核对工具与回答。'],
      ['agent-runbook-edit', '给助手补一条手册', '让设备全名和简称都能查到手册，排除其他设备和无关问题。'],
      ['agent-runtime', '让中断的任务接着跑', '让乙接手一次，再试一次取消。解释甲迟到的结果为什么写不进去。'],
      ['agent-release', '发布、回滚并复盘', '试发两个候选版本，再回滚。用两项任务的引用核对执行版本。'],
    ],
  },
  {
    label: '第 8～10 天', title: '权限、输入预算与模型接入准备', guide: 'docs/agent-app-roadmap.md', anchor: '首周之后的三次练习',
    lessons: [
      ['agent-tool-policy', '检查工具到底执行了几次', '比较权限拒绝与工具报错，找到工具函数实际运行次数的证据。'],
      ['agent-context-lab', '给下一轮模型挑资料', '只留下两条手册，解释保留和舍弃的理由。'],
      ['agent-model-baseline', '为接入模型留下对照样例', '对照有匹配和无匹配两次调用，记下换用模型 API 后仍要满足的行为。'],
    ],
  },
  {
    label: '第 11～14 天', title: '用 Go 接通模型模拟接口', guide: 'docs/agent-http-lab.md',
    lessons: [
      ['agent-http-request', '读懂两轮模型请求', '运行 ok，画出两轮模型请求和一次工具执行的先后顺序。'],
      ['agent-http-results', '让模型看到工具结果', '临时去掉结果回填，观察重复请求，再补回这行 Go 代码。'],
      ['agent-http-failures', '定位两类接口失败', '分别运行 busy 和 conflict，用响应码和事件判断错误发生在哪一层。'],
      ['agent-http-check', '给商店助手写验收测试', '给无匹配场景新增断言，故意写错一次，再按实际约定修复。'],
    ],
  },
  {
    label: '第 15 天', title: '独立排查运行记录', guide: 'docs/agent-diagnosis.md',
    lessons: [
      ['agent-diagnosis', '独立排查五份助手运行记录', '先数工具真正完成了几次，再判断问题出在哪里。答完可以只重练错题。'],
    ],
  },
  {
    label: '第 16 天', title: '按调用编号配对', guide: 'docs/agent-call-id.md',
    lessons: [
      ['agent-call-id', '把两次工具查询的结果配对', '同一个工具返回两份结果，试着按调用编号配对，再找出缺失、陌生和重复的编号。'],
    ],
  },
  {
    label: '第 17 天', title: '检查模型回复格式', guide: 'docs/agent-reply.md',
    lessons: [
      ['agent-http-decode', '检查模型回复能否解析', '同样是 HTTP 200，分清回复格式错误、指令冲突和正常查询。'],
    ],
  },
  {
    label: '第 18 天', title: '定位模型请求超时', guide: 'docs/agent-timeout.md',
    lessons: [
      ['agent-http-timeout', '模型请求在哪一步超时了', '调整等待上限，对比没收到状态码、正文没读完和服务返回 503。'],
    ],
  },
];

export const agentLessons = agentStages.flatMap(stage => stage.lessons);
export const agentDay = id => agentLessons.findIndex(([taskId]) => taskId === id) + 1;

export function nextAgentLesson(tasks) {
  return agentLessons.find(([id]) => tasks.some(task => task.id === id && !task.note));
}

export const videoGuidePath = 'docs/agent-video-guide.md';

// 每节以二级标题开头，以回到练习的链接结尾。用任务编号核对，避免调课后显示别天的视频。
export function dailyVideo(markdown, day, taskId) {
  const section = markdown.split(/^## /m).find(part => part.startsWith(`Day ${day} · `));
  if (!section?.trimEnd().endsWith(`/#/tasks/${taskId})`)) return '';
  // 课内已在做这道题，只展示视频和问题，省去重复标题与跳回自身的链接。
  return section.slice(section.indexOf('\n'), section.lastIndexOf('\n[')).trim();
}
