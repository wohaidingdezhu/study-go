import { useState } from 'react';
import { BookStart } from './BookStart.jsx';
import ConceptQuestion from './ConceptQuestion.jsx';

import { agentDay, agentLessons, agentStages, videoGuidePath } from './agent-path.js';
import { dailyPractice, firstAgentReview, nextAgentReview } from './agent-daily.js';
import { sections } from './glossary.js';

// 每日课和名词词典显示同一份定义与判断题，方便从任务回到概念复习。
export const dailyConcepts = sections.filter(section => section.daily);

export function AgentConceptLesson({ section, guideURL, guideLinks, children }) {
  return <section className="panel lesson-panel"><h2>{section.daily.title}</h2>
    <details className="course-stage"><summary>用项目里的例子理解这几个词</summary>
      <dl>{section.terms.map(([term, english, meaning, example]) => <div key={term}>
        <dt><strong>{term}</strong> <span lang="en">{english}</span></dt>
        <dd>{meaning} {example}</dd>
      </div>)}</dl>
    </details>
    <ConceptQuestion key={section.drill.task} title="读完例子，试着判断" lesson={section.drill} />
    {children}
    <h3>去本机验证</h3><p>{section.daily.step}</p>
    <a href={guideURL('docs/agent-first-week.md', section.daily.anchor)}>查看本日命令和结果读法 →</a>
    <details className="course-stage"><summary>继续看实验说明和源码</summary>{guideLinks}</details>
  </section>;
}

export function AgentWarmup({ taskId, retry = false }) {
  return <details className="course-stage daily-practice">
    <summary>{retry ? '再做一次本课热身题' : '只有 5 分钟？用浏览器做一道热身题'}</summary>
    <ConceptQuestion title="先想一想，再选答案" lesson={dailyPractice[taskId]} />
    <p>{retry ? '重做热身题不会改变复习日期。' : '热身不计进度。进入这节课，完成实验并保存练习记录后再学下一课。'}</p>
  </details>;
}

export function AgentPath({ data, drafts, guideURL, reviewURL, next }) {
  const review = firstAgentReview(data.due);
  const upcoming = !review && nextAgentReview(data.tasks);
  const unfinished = data.tasks.filter(task => drafts[task.id]);
  const stage = agentStages.find(group => group.lessons.includes(next)) ?? agentStages.at(-1);
  const completed = new Set(data.tasks.filter(task => task.note).map(task => task.id));
  const recorded = agentLessons.filter(([id]) => completed.has(id)).length;
  return <div className="lesson-column">
    {!completed.size && !unfinished.length && <BookStart />}
    <div className="page-head"><h1>今天学 AI Agent</h1><span className="tag">已记录 {recorded} / {agentLessons.length} 课</span></div>
    {review && <aside className="daily-review">
      <a href={reviewURL(null, review.taskId)}>先复习 Day {review.day} · {review.count} 张到期卡片 →</a>
      <span>{agentLessons[review.day - 1][1]}</span>
    </aside>}
    {upcoming && <p className="daily-upcoming">今天的 Agent 复习已完成。下次复习在 <time dateTime={upcoming.date}>{upcoming.date}</time>，共 {upcoming.count} 张卡片。</p>}
    <section className="panel lesson-panel">
      {next ? <>
        <h2>Day {agentDay(next[0])} · {next[1]}</h2>
        <p>{next[2]}</p>
        <div className="daily-start">
          <a className="btn primary" href={'#/tasks/' + next[0]}>进入这节课 →</a>
          <span>{dailyPractice[next[0]].setup}</span>
        </div>
        <AgentWarmup key={next[0]} taskId={next[0]} />
      </> : <>
        <h2>回顾你的 Agent 实验</h2>
        <p>已记录全部 {agentLessons.length} 课。合上讲义，用五份运行记录再练一次，看看能否独立找到出错的步骤。</p>
        <a className="btn primary" href="#/tasks/agent-diagnosis">再练一次独立排查 →</a>
      </>}
      {unfinished.map(task => <p key={task.id}><a className="subtle-link" href={'#/tasks/' + task.id + '?at=note'}>接着写「{task.title}」的记录 →</a></p>)}
    </section>
    <nav className="daily-links" aria-label="更多学习入口">
      <a className="subtle-link" href="#/review">全部复习卡片（到期 {data.due.length} 张） →</a>
      <a className="subtle-link" href="#/today/backend">进入 Go × Java 后端学习路线 →</a>
    </nav>
    <section className="panel lesson-panel">
      <h2>Agent 学习路线</h2>
      <a className="subtle-link" href={guideURL(videoGuidePath)}>选看视频 · {agentLessons.length} 天配套清单 →</a>
      <div className="agent-stages">{agentStages.map(group => {
        const { lessons } = group;
        const count = lessons.filter(([id]) => completed.has(id)).length;
        return <details className="course-stage" key={group.label} open={group === stage}>
          <summary>{group.label} · 已记录 {count} / {lessons.length}</summary>
          <ol className="starter-route" aria-label={group.label + '学习路线'}>{lessons.map(([id, title]) =>
            <li key={id}><a href={'#/tasks/' + id} aria-current={id === next?.[0] ? 'step' : undefined}>
              <span>Day {agentDay(id)} · {title}</span>
              <small>{completed.has(id) ? '已记录' : id === next?.[0] ? '建议现在学' : '待学习'}</small>
            </a></li>)}</ol>
          <a className="subtle-link" href={guideURL(group.guide, group.anchor)}>查看{group.label}练习与验收标准 →</a>
        </details>;
      })}</div>
    </section>
  </div>;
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
