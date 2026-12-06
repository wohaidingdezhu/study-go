import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';

// 顺序也是首页推荐下一课的依据。复用原课程编号，旧笔记和复习卡会继续生效。
export const agentLessons = [
  ['agent-loop', '跟着助手查一次手册', '说出谁提出工具调用、谁执行、谁读取结果。'],
  ['agent-context', '找出助手漏掉了哪份手册', '换一次检索上限，找出少了哪条资料。'],
  ['agent-evaluation', '核对回答是否有依据', '用同一份手册，分清有依据、说反了和证据不足的回答。'],
  ['agent-stock-tool', '动手写一个 Go 库存工具', '让助手区分卖光和查无商品，再用四个测试核对工具与回答。'],
  ['agent-runtime', '让中断的任务接着跑', '用本机实验验证任务恢复，核对恢复前后的记录。'],
  ['agent-release', '发布、回滚并复盘', '比较一次发布和一次回滚，解释旧任务用哪个版本。'],
];

export function nextAgentLesson(tasks) {
  return agentLessons.find(([id]) => tasks.some(task => task.id === id && !task.note));
}

export function AgentPath({ data, drafts, guideURL, next }) {
  const unfinished = data.tasks.filter(task => drafts[task.id]);
  return <div className="lesson-column"><div className="page-head"><h1>今天学 AI Agent</h1></div>
    <section className="panel lesson-panel"><h2>{next ? next[1] : '回顾你的 Agent 实验'}</h2>
      <p>{next ? next[2] : '从一条工具请求讲起，沿着结果、评估和运行记录解释整个过程。'}</p>
      <a className="btn primary" href={next ? '#/tasks/' + next[0] : '#/review'}>{next ? '进入这节课' : '打开复习卡片'} →</a>
      <ol className="starter-route" aria-label="Agent 学习路线">{agentLessons.map(([id,title]) =>
        <li key={id}><a href={'#/tasks/' + id}><span>{title}</span><small>{data.tasks.find(t => t.id === id)?.note ? '已记录' : id === next?.[0] ? '建议现在学' : '待学习'}</small></a></li>)}</ol>
      <a className="subtle-link" href={guideURL('docs/agent-app-roadmap.md')}>查看每日练习与验收标准 →</a>
    </section>
    {unfinished.map(task => <a key={task.id} href={'#/tasks/' + task.id + '?at=note'}>接着写「{task.title}」的记录</a>)}
    <a className="subtle-link" href="#/review">复习卡片（今天到期 {data.due.length} 张） →</a>
    <a className="subtle-link" href="#/today/backend">进入 Go × Java 后端学习路线 →</a></div>;
}

const cases = [
  { question: '缓存服务 Redis 掉线了，商品还能查吗？', found: true },
  { question: '如何烤面包？', found: false },
];

export function AgentFirstLesson({ onWriteNote }) {
  const [sample, setSample] = useState(0);
  const [step, setStep] = useState(0);
  const {question, found} = cases[sample];
  return <section className="panel lesson-panel"><h2>帮一位店员查手册</h2>
    <p>Agent 是能围绕目标选择下一步、调用工具并利用结果继续工作的程序。这次用固定规则模拟模型的选择，浏览器就能练习。</p>
    <p>店员问「{question}」</p>
    {step === 0 && <><p>模型先决定要查什么，再请程序帮忙。这种请求叫“工具调用”。这里的工具只做一件事：查商店手册。</p>
      <button className="btn primary" onClick={() => setStep(1)}>看模型提出的请求</button></>}
    {step >= 1 && <div className="product-reply"><strong>模型想查什么？</strong><p><code>name</code> 是工具名，<code>query</code> 是要查的问题。执行器是负责检查并运行工具的那段程序。</p><pre><code>{JSON.stringify({name:'retrieve_runbook', query:question}, null, 2)}</code></pre></div>}
    {step === 1 && <button className="btn primary" onClick={() => setStep(2)}>让执行器检查权限并查手册</button>}
    {step >= 2 && <div className="answer"><h3>工具返回</h3><p>{found ? '找到 1 条，编号 cache-fallback。Redis 是用来加快查询的缓存；它下线后，如果存放商品记录的主数据库仍然可用，就可以去那里查。' : '找到 0 条。商店手册没有烘焙资料。'}</p></div>}
    {step === 2 && <ConceptQuestion key={sample} title="轮到你决定下一步" lesson={{
      question: '执行器把工具结果放进下一轮模型输入，这叫结果回填。根据这次结果，助手可以怎样答？',
      choices: ['根据找到的手册，说明恢复商品查询需要什么条件', '说明手册没有匹配资料'],
      correct: found ? '根据找到的手册，说明恢复商品查询需要什么条件' : '说明手册没有匹配资料',
      answer: found ? '回答要保留“主数据库可用”这个条件，并引用 cache-fallback。' : '工具正常结束也可能找不到资料，此时引用列表应为空。',
      hint: '先看工具返回了几条，再看资料能支持什么。'
    }}><button className="btn primary" onClick={() => setStep(3)}>查看本次答复</button></ConceptQuestion>}
    {step === 3 && <><p role="status">{found ? '助手答复：如果主数据库仍可用，商店可以从主数据库查商品。依据：cache-fallback。' : '助手答复：运行手册里没有匹配的条目。引用 0 条。'}</p>
      {!found && <button className="btn primary" onClick={onWriteNote}>记下两次查询的区别</button>}
      <button className="btn" onClick={() => { setSample(1-sample); setStep(0); }}>{found ? '换个手册答不了的问题' : '再练有依据的问题'} →</button></>}
  </section>;
}
