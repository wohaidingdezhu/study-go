import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';

import { agentLessons, videoGuidePath } from './agent-path.js';
import { sections } from './glossary.js';

// 每日课和名词词典显示同一份定义与判断题，方便从任务回到概念复习。
export const dailyConcepts = sections.filter(section => section.daily);

export function AgentConceptLesson({ section, guideURL, guideLinks }) {
  return <section className="panel lesson-panel"><h2>{section.daily.title}</h2>
    <ConceptQuestion key={section.drill.task} title="先试着判断" lesson={section.drill} />
    <details className="course-stage"><summary>用项目里的例子理解这几个词</summary>
      <dl>{section.terms.map(([term, english, meaning, example]) => <div key={term}>
        <dt><strong>{term}</strong> <span lang="en">{english}</span></dt>
        <dd>{meaning} {example}</dd>
      </div>)}</dl>
    </details>
    <h3>去本机验证</h3><p>{section.daily.step}</p>
    <a href={guideURL('docs/agent-first-week.md', section.daily.anchor)}>查看本日命令和结果读法 →</a>
    <details className="course-stage"><summary>继续看实验说明和源码</summary>{guideLinks}</details>
  </section>;
}

export function AgentPath({ data, drafts, guideURL, next }) {
  const unfinished = data.tasks.filter(task => drafts[task.id]);
  const dayIndex = agentLessons.indexOf(next);
  const stages = [
    { end: 7, label: '首周', guide: guideURL('docs/agent-first-week.md') },
    { end: 10, label: '第 8～10 天', guide: guideURL('docs/agent-app-roadmap.md', '首周之后的三次练习') },
    { end: 14, label: '第 11～14 天', guide: guideURL('docs/agent-http-lab.md') },
    { end: 15, label: '第 15 天', guide: guideURL('docs/agent-diagnosis.md') },
    { end: 16, label: '第 16 天', guide: guideURL('docs/agent-call-id.md') },
  ];
  const stage = stages.find(item => next && dayIndex < item.end) ?? stages.at(-1);
  const completed = new Set(data.tasks.filter(task => task.note).map(task => task.id));
  return <div className="lesson-column"><div className="page-head"><h1>今天学 AI Agent</h1></div>
    <section className="panel lesson-panel"><h2>{next ? 'Day ' + (dayIndex + 1) + ' · ' + next[1] : '回顾你的 Agent 实验'}</h2>
      <p>{next ? next[2] : '从一条工具请求讲起，沿着结果、评估和运行记录解释整个过程。'}</p>
      <a className="btn primary" href={next ? '#/tasks/' + next[0] : '#/review'}>{next ? '进入这节课' : '打开复习卡片'} →</a>
      <p><a className="subtle-link" href={guideURL(videoGuidePath)}>选看视频 · {agentLessons.length} 天配套清单 →</a></p>
      <div className="agent-stages">{stages.map((group, index) => {
        const start = stages[index - 1]?.end ?? 0;
        const lessons = agentLessons.slice(start, group.end);
        const count = lessons.filter(([id]) => completed.has(id)).length;
        return <details className="course-stage" key={group.label} open={group === stage}>
          <summary>{group.label} · 已记录 {count} / {lessons.length}</summary>
          <ol className="starter-route" aria-label={group.label + '学习路线'}>{lessons.map(([id, title], offset) =>
            <li key={id}><a href={'#/tasks/' + id} aria-current={id === next?.[0] ? 'step' : undefined}>
              <span>Day {start + offset + 1} · {title}</span>
              <small>{completed.has(id) ? '已记录' : id === next?.[0] ? '建议现在学' : '待学习'}</small>
            </a></li>)}</ol>
          <a className="subtle-link" href={group.guide}>查看{group.label}练习与验收标准 →</a>
        </details>;
      })}</div>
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
