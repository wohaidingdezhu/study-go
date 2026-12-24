import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { guideURL, lazyPage, roadmapPath } from './navigation.jsx';
import RepairReview from './RepairReview.jsx';
import ReviewAnswer from './ReviewAnswer.jsx';
import { changeDraft } from './note-drafts.js';
import SourceGuide from './SourceGuide.jsx';
import AgentTask, { agentNoteHints } from './AgentTask.jsx';
import { agentDay, agentLessons, agentStages, dailyVideo, nextAgentLesson, videoGuidePath } from './agent-path.js';
import { AgentPath, AgentWarmup } from './AgentLearning.jsx';
import { BookStart, PracticeIntroduction } from './BookStart.jsx';
import { chapters, chapterURL } from './backend-book.js';

const Concepts = lazyPage(() => import('./Concepts.jsx'));
const Glossary = lazyPage(() => import('./Glossary.jsx'));
const ReadProduct = lazyPage(() => import('./ReadProduct.jsx'));
const ProductTable = lazyPage(() => import('./ProductTable.jsx'));
const OrderJourney = lazyPage(() => import('./OrderJourney.jsx'));
const LastItemLab = lazyPage(() => import('./LastItemLab.jsx'));
const CacheReadLab = lazyPage(() => import('./CacheReadLab.jsx'));
const HttpOrderLesson = lazyPage(() => import('./HttpOrderLesson.jsx'));
const CartCheck = lazyPage(() => import('./CartCheck.jsx'));
const StockLookup = lazyPage(() => import('./StockLookup.jsx'));
const OrderRetryLab = lazyPage(() => import('./OrderRetryLab.jsx'));

const nav = [
  ['today', '◈', '今日学习'], ['basics', '◇', '后端基础'], ['roadmap', '▦', '12 周路线'], ['tasks', '▤', '全部课程'],
  ['review', '↻', '复习卡片'], ['agent', '>_', 'Agent 实验'],
];
const firstLessons = [
  { id: 'read-product', title: '查商品，读懂网页的回复', prompt: '你想买一本笔记本。点一下查询，再从后台发回的回复里找出店里还剩几本。', action: '查询 1 号商品' },
  { id: 'product-table', title: '看商品表，找出库存从哪来', prompt: '打开后台保存商品的表，卖出一本笔记本，再查一次，看看哪一个格子变了。', action: '打开商品表' },
  { id: 'order-journey', title: '买一本书，追到订单和通知', prompt: '点一次购买，观察库存、订单和通知。找出订单已经保存、通知还没到的那一步。', action: '跟一笔订单' },
];
const stages = [
  { title: '在网页里走通一笔购买', description: '查询、读表、下单，三课都可以直接在浏览器里练。', ids: firstLessons.map(lesson => lesson.id) },
  { title: '开始写 Go 和 Java', description: '把刚才查库存的步骤写成函数，再让它接收网页请求。', ids: ['stock', 'cart-check', 'http', 'code-foundations', 'idempotency', 'electron-ipc'] },
  { title: '订单正确性', description: '并发、事务和查询', ids: ['concurrency', 'database', 'pagination', 'spring-mysql'] },
  { title: '跨服务与交付', description: '缓存、消息、取消、可观测和综合实战', ids: ['cache', 'messaging', 'async-cancellation', 'reliability', 'project'] },
  ...agentStages.map(group => ({
    title: 'Agent · ' + group.label, description: group.title, ids: group.lessons.map(([id]) => id),
  })),
];

function guideHeading(text) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
}

const post = (data) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });

async function request(path, options, read = (_response, body) => body) {
  if (__PAGES__) return (await import('./pages.js')).pagesRequest(path, options);
  const res = await fetch(path, options);
  const body = await res.json().catch(() => null);
  if (!res.ok || body === null) {
    throw Object.assign(new Error(body?.error || `请求失败（${res.status}），请重试。`), { status: res.status });
  }
  return read(res, body);
}

function requestRunID(path, options) {
  return request(path, options, (response) => {
    // Location 保留十进制任务 ID，避免经由 JavaScript Number 丢失精度。
    const route = response.headers.get('Location')?.match(/^\/runs\/([1-9][0-9]*)$/);
    if (!route) throw new Error('服务没有返回有效的任务地址。');
    return route[1];
  });
}

// from 保留本次复习的课程，答错后重练仍可回到同一组到期卡片。
function reviewURL(cardId, taskId) {
  const path = cardId ? '#/review/' + encodeURIComponent(cardId) : '#/review';
  return taskId ? path + '?from=' + encodeURIComponent(taskId) : path;
}

function Notice({ message }) {
  return message && <div className="notice" role="alert">{message}</div>;
}

export default function Workbench({ route, drafts, setDrafts, canRestore }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const snapshot = useRef(0);
  // 初答只在这次错题重练中用来对照，不写入练习笔记或复习评分。
  const [repairAttempt, setRepairAttempt] = useState(null);
  function openRepair(id, scopeId, response) {
    const target = reviewURL(id, scopeId);
    setRepairAttempt({ target, response });
    location.hash = target;
  }
  useEffect(() => {
    setRepairAttempt(attempt => attempt?.target === location.hash ? attempt : null);
  }, [route]);

  async function refresh() {
    const version = ++snapshot.current;
    try {
      const next = await request('/api/study');
      // 后发请求优先，页面刷新与一次保存同时发生时避免旧快照覆盖新数据。
      if (version === snapshot.current) { setData(next); setError(''); }
    } catch (err) {
      if (version === snapshot.current) setError(err.message);
    }
  }

  useEffect(() => {
    // 跨过午夜时重新读取到期卡片。按本地日历计算下一天，避免夏令时切换带来的偏差。
    let rollover;
    const refreshOnFocus = () => {
      window.clearTimeout(rollover);
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      rollover = window.setTimeout(refreshOnFocus, Math.max(1000, midnight.getTime() - Date.now()));
      void refresh();
    };
    window.addEventListener('focus', refreshOnFocus);
    refreshOnFocus();
    return () => {
      window.clearTimeout(rollover);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, []);

  const reading = route.page === 'concepts';
  const activePage = reading ? 'basics' : route.page;
  const sourceChapter = chapters.find(item => route.from === 'basics-' + item.id);
  const section = route.page === 'order-retry' ? '下单重试实验' : nav.find(([id]) => id === activePage)?.[2] ?? '学习材料';
  const task = data?.tasks.find(({ id }) => id === route.detail);
  const sourceTask = data?.tasks.find(({ id }) => id === route.from);
  const nextAgent = data && nextAgentLesson(data.tasks);
  let content;
  if (route.page === 'concepts' && route.detail === 'glossary') content = <Glossary guideURL={guideURL} />;
  else if (route.page === 'concepts') content = <Concepts topic={route.detail} guideURL={guideURL} />;
  else if (route.page === 'roadmap') content = <Guide key={roadmapPath} path={roadmapPath} at={route.at} sourceTask={sourceTask} />;
  else if (route.page === 'agent') content = __PAGES__ ? <HostedAgent /> : <Agent id={route.detail} />;
  else if (route.page === 'order-retry') content = <OrderRetryLab />;
  else if (route.page === 'guide') content = <Guide key={route.detail} path={route.detail} at={route.at} sourceTask={sourceTask} sourceChapter={sourceChapter} practice={route.practice} />;
  else if (!data) content = error ? <section className="panel"><Notice message={error} /><button className="btn" onClick={refresh}>重试</button></section> : <p role="status">正在读取学习进度…</p>;
  else if (route.page === 'tasks') content = route.detail && task ? <Task key={task.id} task={task} refresh={refresh} nextAgent={nextAgent}
    draft={drafts[task.id] ?? null} canRestore={canRestore} resumeNote={route.at === 'note'}
    setDraft={(next, expected) => setDrafts(current => changeDraft(current, task.id, next, expected))} /> : <RouteList tasks={data.tasks} />;
  else if (route.page === 'review' && route.detail) content = <RepairReview key={route.detail} id={route.detail} request={request} firstResponse={repairAttempt?.response} returnURL={reviewURL(null, sourceTask?.id)} />;
  else if (route.page === 'review') content = <Review key={sourceTask?.id ?? 'all'} due={data.due} upcoming={data.upcoming} refresh={refresh} openRepair={openRepair} scope={sourceTask} nextAgent={nextAgent} />;
  else if (route.page === 'today' && route.detail === 'backend') content = <><a className="back" href="#/today">← AI Agent 学习路线</a><Today data={data} drafts={drafts} /></>;
  else content = <AgentPath reviewURL={reviewURL} next={nextAgent} data={data} drafts={drafts} guideURL={guideURL} />;

  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="#/basics"><span className="brand-mark" aria-hidden="true">&gt;_</span><span><strong>Go × Java</strong><small>后端学习工作台</small></span></a>
      <nav aria-label="导航">
        {nav.map(([id, icon, label]) => <a key={id} href={`#/${id}`} className={activePage === id ? 'selected' : ''}
          aria-current={activePage === id ? 'page' : undefined}><span className="nav-icon" aria-hidden="true">{icon}</span>{label}</a>)}
      </nav>
      <a className="career" href={guideURL('docs/backend-job-roadmap.md')}><span>岗位能力地图</span><span aria-hidden="true">↗</span></a>
    </aside>
    <main>
      <header className="bar"><span>工作台 <span className="crumb" aria-hidden="true">/</span> <strong>{section}</strong></span><span className="local"><i /> {__PAGES__ ? '浏览器进度' : '本机进度'}</span></header>
      <div className="canvas">{data && <Notice message={error} />}
        {reading && <div className="book-tabs" role="navigation" aria-label="基础学习方式">
          <a href="#/basics">图解教材</a>
          <a href="#/concepts" aria-current={route.page === 'concepts' && route.detail !== 'glossary' ? 'page' : undefined}>概念速览</a>
          <a href="#/concepts/glossary" aria-current={route.detail === 'glossary' ? 'page' : undefined}>名词解释</a>
        </div>}
        <Suspense fallback={<p role="status">正在加载课程…</p>}>{content}</Suspense>
      </div>
    </main>
  </div>;
}

function BeginnerPath({ tasks }) {
  const completed = new Set(tasks.filter(task => task.note).map(task => task.id));
  const nextIndex = firstLessons.findIndex(lesson => !completed.has(lesson.id));
  const lesson = firstLessons[nextIndex];
  return <section className="panel lesson-panel course-start">
    <h2>{lesson ? `第 ${nextIndex + 1} 课 · ${lesson.title}` : '三节网页入门课已完成'}</h2>
    {nextIndex === 0 && <div className="query-flow" aria-label="前端和后端怎样合作">
      <div><strong>前端 · 商品页</strong><span>替顾客问：1 号商品还有几本？</span></div>
      <span aria-hidden="true">→</span>
      <div><strong>后端 · 商店程序</strong><span>查商品记录，发回结果</span></div>
    </div>}
    {lesson && <><p>{lesson.prompt}</p><div className="actions"><a className="btn primary" href={`#/tasks/${lesson.id}`}>{lesson.action} →</a></div></>}
    <ol className="starter-route" aria-label="网页入门路线">{firstLessons.map((item, index) =>
      <li key={item.id}><a href={`#/tasks/${item.id}`}><span>{index + 1}. {item.title}</span>
        <small>{completed.has(item.id) ? '已完成' : index === nextIndex ? '建议现在学' : '待学习'}</small></a></li>)}</ol>
    <a className="subtle-link" href="#/concepts">遇到生词？看图学概念 →</a>
  </section>;
}

function Today({ data, drafts }) {
  // Agent 练习单独推进，第一次进入后端路线仍从查商品开始。
  const backendTasks = data.tasks.filter(task => !task.id.startsWith('agent-'));
  const done = backendTasks.filter(task => task.note).length;
  const unfinished = data.tasks.filter(task => drafts[task.id]);
  const resume = unfinished.length > 0 && <section className="panel"><h2>继续写练习记录</h2>
    <ul className="guide-links">{unfinished.map(task => <li key={task.id}><a href={`#/tasks/${task.id}?at=note`}>{task.title} →</a></li>)}</ul></section>;
  // 已有笔记的学员继续做原课程，新加入的入门课也可随时从目录打开。
  const next = backendTasks.find(t => !t.note && t.id !== 'read-product') ?? backendTasks.find(t => !t.note);
  const nextReview = data.due[0];
  // 刚开始时一次只推荐一课。已进入后续课程的人仍能从原来的工作台接着学。
  if (done < firstLessons.length && backendTasks.every(t => !t.note || firstLessons.some(l => l.id === t.id))) return <div className="lesson-column">
    <div className="page-head"><div><h1>{done ? '接着上次，继续学后端' : '从零开始学后端'}</h1><p>先读基础讲解，再按需进入下面的网页练习。</p></div></div>
    <BookStart />{resume}<BeginnerPath tasks={data.tasks} />{data.due.length > 0 && <a className="subtle-link" href="#/review">复习已学内容（{data.due.length} 张卡片） →</a>}</div>;
  return <>
    <div className="page-head"><h1>今日学习</h1></div>
    {resume}
    <section className="panel lesson-panel"><h2>{next?.title ?? '所有练习都已完成'}</h2>
      <p>{next?.id === 'stock' ? '你已经在网页里查过库存。现在选 Go 或 Java，把同一个查询写成函数，再换一种语言对照。' : firstLessons.find(lesson => lesson.id === next?.id)?.prompt ?? next?.practice ?? '可以回顾做过的题，再换一个输入试试。'}</p>
      <a className="btn primary" href={next ? `#/tasks/${next.id}` : '#/review'}>{next ? '继续这道练习' : '打开复习卡片'} →</a>
    </section>
    <section className="overview" aria-label="学习进度">
      <article className="metric"><span className="metric-icon">✓</span><div><span>已做后端练习</span><strong>{done}<small> / {backendTasks.length}</small></strong></div></article>
      <article className="metric"><span className="metric-icon mint">↻</span><div><span>今日待复习</span><strong>{data.due.length}<small> 张</small></strong></div></article>
      <article className="metric"><span className="metric-icon sand">▤</span><div><span>项目阶段</span><strong>{stages.length}<small> 个</small></strong></div></article>
    </section>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><h2>项目路线</h2><a href="#/tasks">全部任务 <span aria-hidden="true">→</span></a></div><StageProgress tasks={data.tasks} /></section>
      <section className="panel review-summary"><div className="panel-head"><h2>闭卷复习</h2><span className="tag">{data.due.length} 张到期</span></div>
        <div className="review-note"><strong>{nextReview?.question ?? '今天没有到期卡片'}</strong>
          <p>{nextReview ? '先独立回答，再对照要点和记录下一次复习。' : '练习完成后，把实际结果记下来，对应题目就会加入复习队列。'}</p></div>
        <a className="subtle-link" href="#/review">{nextReview ? '开始复习' : '查看复习队列'} <span aria-hidden="true">→</span></a>
      </section>
    </div>
  </>;
}

function StageProgress({ tasks }) {
  const index = stages.findIndex((stage) => stage.ids.some((id) => !tasks.find((item) => item.id === id)?.note));
  return <ol className="stages">{stages.map((stage, i) => {
    const count = stage.ids.filter((id) => tasks.find((task) => task.id === id)?.note).length;
    const state = count === stage.ids.length ? 'done' : index === i ? 'current' : '';
    return <li key={stage.title} className={state}><span className="stage-icon" aria-hidden="true">{state === 'done' ? '✓' : (i + 1).toString().padStart(2, '0')}</span>
      <div><strong>{stage.title}</strong><small>{stage.description}</small></div><span className="stage-count">{count}/{stage.ids.length}</span></li>;
  })}</ol>;
}

function RouteList({ tasks }) {
  return <><div className="page-head"><div><h1>全部课程</h1><p>从查商品开始练后端，也可以去<a className="subtle-link" href="#/today">今日学习</a>按天练 Agent。</p></div></div>
    <BookStart /><BeginnerPath tasks={tasks} />
    <div className="lesson-column task-steps">{stages.slice(1).map(stage => <details className="panel course-stage" key={stage.title}><summary>{stage.title}</summary>
      <p className="muted">{stage.description}</p><ul className="task-list">{stage.ids.map((id) => {
        const task = tasks.find((item) => item.id === id);
        return task && <li key={id}><a href={`#/tasks/${id}`}><span><span className={`task-check ${task.note ? 'is-done' : ''}`} aria-hidden="true">{task.note ? '✓' : '○'}</span>{agentDay(id) > 0 && 'Day ' + agentDay(id) + ' · '}{task.title}</span><span aria-hidden="true">→</span></a></li>;
      })}</ul></details>)}</div></>;
}

// 草稿每次输入都要及时保存，但题目、视频和实验只在课程数据变化时重新渲染。
const TaskLesson = memo(function TaskLesson({ task, noteField }) {
  const day = agentDay(task.id);
  const taskGuideURL = (path, anchor) => guideURL(path, anchor, task.id);
  const guideLinks = <ul className="guide-links">{task.guide.split(' | ').map((entry) => {
      const [path, label] = entry.split(' · ');
      return <li key={entry}><a href={taskGuideURL(path)}>{label || path} <span aria-hidden="true">↗</span></a></li>;
    })}</ul>;
  return <>
    <PracticeIntroduction taskId={task.id} />
    {day > 0 && <LessonVideo key={task.id} day={day} task={task} />}
    {task.id === 'product-table' && <ProductTable />}
    {task.id === 'order-journey' && <OrderJourney />}
    {task.id === 'database' && <LastItemLab guideURL={taskGuideURL} />}
    {task.id === 'cache' && <CacheReadLab guideURL={taskGuideURL} />}
    {task.id === 'http' && <HttpOrderLesson guideURL={taskGuideURL} />}
    {task.id === 'cart-check' && <CartCheck />}
    {task.id === 'stock' && <StockLookup guideURL={taskGuideURL} />}
    {day > 0 ? <AgentTask task={task} guideURL={taskGuideURL} guideLinks={guideLinks}
      guideHeading={guideHeading} onWriteNote={() => noteField.current?.focus()} /> :
    task.id === 'stock' ? <details className="panel course-stage"><summary>对照两门语言的参考解</summary>{guideLinks}</details> :
    task.id === 'order-journey' ? <details className="panel course-stage"><summary>接下来，怎样自己做出这个后端？</summary>{guideLinks}</details> :
    task.id === 'product-table' ? <details className="panel course-stage"><summary>想自己写数据库指令？展开 SQL 讲义</summary>
      <p>先做上面的网页练习。想用代码做同样的事时，再读这里。</p>{guideLinks}</details> :
    <section className="panel"><h2>{{ http: '在真实的 Go 和 Java 服务上试一次', database: '在真实数据库里验证', cache: '在真实服务里核对缓存日志', 'cart-check': '把购物车预检写成函数' }[task.id] || '先打开这份讲解'}</h2><p>{task.id === 'cart-check' ? '打开题目，用 Go 或 Java 实现刚才的判断。测试还会检查空购物车、缺少商品和预检后原库存是否改变。' : task.practice}</p>
    {guideLinks}{task.id === 'idempotency' && <p className="actions"><a className="btn" href="#/order-retry">打开下单重试实验</a></p>}</section>}
  </>;
});

function Task({ task, refresh, nextAgent, draft, setDraft, canRestore, resumeNote }) {
  // 未编辑时跟随最新记录。开始输入后，把草稿和当时的版本一起保留。
  const taskGuideURL = (path, anchor) => guideURL(path, anchor, task.id);
  const day = agentDay(task.id);
  const note = draft?.text ?? task.note ?? '';
  const stale = draft != null && draft.revision !== task.revision;
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const noteField = useRef(null);
  useEffect(() => { if (resumeNote) noteField.current?.focus(); }, [resumeNote]);
  async function save(event) {
    event.preventDefault();
    setBusy(true); setError(''); setStatus('');
    try {
      await request(`/api/practice/${task.id}`, post({ evidence: note, expectedRevision: draft?.revision ?? task.revision }));
      setStatus(__PAGES__ ? '已保存到此浏览器，可开始闭卷复习。' : '已保存到本机，可开始闭卷复习。');
      await refresh();
      setDraft(null, draft);
    } catch (err) {
      setError(err.message);
      if (err.status === 409) await refresh();
    }
    finally { setBusy(false); }
  }
  if (task.id === 'read-product') return <ReadProduct task={task} guideURL={taskGuideURL} save={async (evidence) => {
    await request('/api/practice/read-product', post({ evidence, expectedRevision: task.revision }));
    await refresh();
  }} />;
  return <><a className="back" href="#/tasks">← 全部课程</a><div className="page-head"><div><h1>{task.title}</h1></div>{task.note && <span className="tag">已记录</span>}</div>
    <div className="lesson-column task-steps">
      <TaskLesson task={task} noteField={noteField} />
      {day > 0 && day <= 3 && !task.note && <div className="actions">
        <a className="btn primary" href={'#/tasks/' + agentLessons[day][0]}>继续看 · {agentLessons[day][1]} →</a>
        <small className="muted">直接看下一课不会更改练习记录。</small>
      </div>}
      <form className="panel" onSubmit={save}><h2>选写 · 记下你看到的结果</h2><p>{task.evidence}</p><label htmlFor="note">我的记录</label><textarea id="note" ref={noteField} rows="7" value={note} disabled={busy}
        onChange={(event) => { const text = event.target.value; setDraft(text === (task.note ?? '') ? null : { text, revision: draft?.revision ?? task.revision }); setStatus(''); }}
        maxLength={2000} required placeholder={task.id === 'product-table' ? '卖出一本前有 __ 本，卖出后有 __ 本。查 2 号时我看到 __，查 999 号时我看到 __。'
          : task.id === 'order-journey' ? '保存订单后库存是 __ 本。这时通知有 __ 条，通知程序处理后有 __ 条。'
          : day > 0 ? agentNoteHints[task.id]
          : task.id === 'stock' ? '我用 __ 跑测试，看到了 __。查 2 号得到 __，查 999 号得到 __，区别是 __。' : '我试了……，看到……，因为……'} />
        {draft && <p className="muted">{canRestore ? '草稿已暂存在此标签页，查讲义或刷新后可以接着写。' : '草稿暂存在当前页面，刷新前请保存练习记录。'}</p>}
        {stale && <div className="answer"><h3>其他窗口已保存的内容</h3><p>{task.note}</p>
          <div className="actions"><button className="btn" type="button" onClick={() => { setDraft({ text: note, revision: task.revision }); setError(''); }}>已对照，继续编辑草稿</button>
            <button className="btn" type="button" onClick={() => { setDraft(null); setError(''); }}>采用已保存内容</button></div></div>}
        <Notice message={error} /><div className="actions"><button className="btn primary" disabled={busy || stale || !note.trim()}>{busy ? '保存中…' : '保存练习记录'}</button>{task.note && <a className="subtle-link" href={reviewURL(null, task.id)}>复习本课 →</a>}</div><p className="feedback" role="status">{status}</p>
      </form>
      {task.id === 'product-table' && task.note && !draft && <a className="btn primary" href="#/tasks/order-journey">下一课：买一本，跟着订单去看通知 →</a>}
      {task.note && !draft && day > 0 && <>
        <AgentContinue next={nextAgent} />
        <AgentWarmup key={task.id} taskId={task.id} retry />
      </>}
      {task.id === 'cart-check' && task.note && !draft && <a className="btn primary" href="#/tasks/http">下一课：用 HTTP 发出购买请求 →</a>}
      {task.id === 'stock' && task.note && !draft && <a className="btn primary" href="#/tasks/cart-check">下一课：用查到的库存判断购物车够不够 →</a>}
      {task.id === 'order-journey' && task.note && !draft && <section className="panel"><h2>接下来，把查库存写成代码</h2><p>还用刚才的商品表。先选 Go 或 Java 写一个函数，验证它能区分「卖光了」和「没找到商品」，再对照另一种语言。</p><a className="btn primary" href="#/tasks/stock">打开第一道代码练习 →</a></section>}
    </div></>;
}

function AgentContinue({ next }) {
  return <a className="btn primary" href={next ? '#/tasks/' + next[0] : '#/today'}>{next ? '接着学：' + next[1] : '回顾 Agent 路线'} →</a>;
}

function Review({ due, upcoming, refresh, scope, nextAgent, openRepair }) {
  const [feedback, setFeedback] = useState('');
  const queue = scope ? due.filter(item => item.taskId === scope.id) : due;
  const card = queue[0];
  return <><div className="page-head"><div><h1>{scope ? '复习本课' : '复习卡片'}</h1>{scope && <p>{scope.title}</p>}{card && <p>合上资料，先独立回答，再揭晓要点。</p>}</div>{card && <span className="tag">还剩 {queue.length} 张</span>}</div>
    {feedback && <p className="feedback" role="status">{feedback}</p>}
    {card && <ReviewCard key={`${card.id}-${card.date}`} card={card} refresh={refresh} scopeId={scope?.id} openRepair={openRepair} onGraded={setFeedback} />}
    {scope && <a className="subtle-link" href="#/review">查看全部到期卡片（{due.length} 张） →</a>}
    {!card && scope && <section className="panel empty"><h2>本课今天没有待复习的卡片</h2>
      {scope.upcoming && <p>本课下次复习在 <time dateTime={scope.upcoming.date}>{scope.upcoming.date}</time>，有 {scope.upcoming.count} 张卡片到期。</p>}
      {!scope.note && !scope.upcoming && <p>回到本课完成练习并保存记录，就可以开始复习。</p>}
      <div className="actions"><a className="btn" href={'#/tasks/' + scope.id}>返回本课</a>{scope.id.startsWith('agent-') && <AgentContinue next={nextAgent} />}</div></section>}
    {!card && !scope && (upcoming
      ? <section className="panel empty"><h2>今天的复习已完成</h2><p>下一次是 <time dateTime={upcoming.date}>{upcoming.date}</time>，有 {upcoming.count} 张卡片到期。</p><a className="btn" href="#/today">回到今日学习</a></section>
      : <section className="panel empty"><h2>从第一张复习卡开始</h2><p>完成一次练习并保存记录，这里就会出现对应的复习题。</p><div className="actions"><a className="btn primary" href="#/tasks/agent-loop">从 Agent 工具调用开始 →</a><a className="subtle-link" href="#/tasks/read-product">从商品查询开始</a></div></section>)}
  </>;
}

function ReviewCard({ card, refresh, onGraded, scopeId, openRepair }) {
  const [response, setResponse] = useState('');
  const [solution, setSolution] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function reveal() {
    setBusy(true); setError('');
    try { setSolution(await request(`/api/review/${card.id}`)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function grade(correct) {
    setBusy(true); setError('');
    const startingRoute = location.hash;
    try {
      const { nextDue } = await request(`/api/review/${card.id}`, post({ date: card.date, streak: card.streak, correct }));
      if (correct) onGraded(`已记录，下次复习 ${nextDue}。`);
      else if (location.hash === startingRoute) openRepair(card.id, scopeId, response);
      await refresh();
    } catch (err) {
      if (err.status === 409) {
        onGraded('这张卡的复习进度已有更新，请按当前队列继续。');
        await refresh();
      } else setError(err.message);
    }
    finally { setBusy(false); }
  }
  return <section className="panel question-card"><span className="tag">{card.task}</span><h2>{card.question}</h2><Notice message={error} />
    {!solution ? <><label htmlFor="recall-response">我的回答（选填，刷新后清空）</label>
      <textarea id="recall-response" rows="3" maxLength={2000} value={response} disabled={busy}
        placeholder="先合上资料，用自己的话写一句，也可以直接口述。" onChange={event => setResponse(event.target.value)} />
      <div className="actions"><button className="btn primary" onClick={reveal} disabled={busy}>揭晓要点</button></div></> : <>
      {response.trim() && <div className="answer"><h3>我的回答</h3><p>{response}</p></div>}
      <ReviewAnswer solution={solution} />
      <div className="actions"><button className="btn" disabled={busy} onClick={() => grade(false)}>需要再练</button><button className="btn primary" disabled={busy} onClick={() => grade(true)}>独立答全</button></div>
    </>}
  </section>;
}

const statusLabels = { queued: '排队中', running: '执行中', succeeded: '已完成', failed: '失败', cancelled: '已取消' };
const eventLabels = { run_created: '任务已创建', tool_requested: '请求工具', tool_completed: '工具已返回', run_completed: '任务已完成', run_failed: '任务失败', tool_denied: '工具被拒绝', run_cancelled: '任务已取消' };
const runDateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

// 与 Go 发布评估中的样本名对应，保留原名方便在命令行查到同一项。
const evalDescriptions = {
  redis_evidence: '问缓存故障，引用商品查询手册',
  queue_evidence: '问通知积压，引用队列排查手册',
  no_matching_evidence: '查过手册、找到零条，并如实告诉店员',
  tool_allowlist: '未获授权的工具，实际执行零次',
};

function HostedAgent() {
  const report = __AGENT_REPLAY__;
  const [scenarioID, setScenario] = useState(report.scenarios[0].id);
  const [release, setRelease] = useState(report.evaluations[0].release);
  const [step, setStep] = useState(0);
  const scenario = report.scenarios.find(({ id }) => id === scenarioID);
  const run = scenario.runs.find((candidate) => candidate.release === release);
  const evaluation = report.evaluations.find((candidate) => candidate.release === release);
  const event = run.events[step];
  return <><div className="page-head"><div><h1>Agent 执行回放</h1><p>对同一个问题比较版本，逐步核对工具请求、证据和发布评估。</p></div></div>
    <section className="panel replay"><div className="panel-head"><h2>对比执行版本</h2><span className="tag">构建时执行 · 固定样本</span></div>
      <div className="replay-scenario"><div><label htmlFor="scenario">场景</label><select id="scenario" value={scenarioID} onChange={(e) => { setScenario(e.target.value); setStep(0); }}>
        {report.scenarios.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
      </select></div><p>{scenario.input}</p></div>
      <div className="replay-versions" role="group" aria-label="执行版本">{scenario.runs.map((candidate) => {
        const passed = report.evaluations.find((result) => result.release === candidate.release).passed;
        return <button className="replay-version" key={candidate.release} aria-pressed={release === candidate.release}
          onClick={() => { setRelease(candidate.release); setStep(0); }}>
          <strong>{candidate.release}</strong><span>{candidate.answer ? `引用 ${candidate.answer.citations.length} 条` : '运行被拒绝'} · {passed ? '门禁通过' : '门禁失败'}</span>
        </button>;
      })}</div>
    </section>
    <div className="detail-grid replay-details">
      <section className="panel"><div className="panel-head"><h2>执行步骤</h2><span className="tag" role="status">{step + 1} / {run.events.length}</span></div>
        <div className="answer"><h3>{eventLabels[event.kind] ?? event.kind}</h3>
          {event.kind === 'tool_requested' && <p>模型提出工具请求 <code>{event.data.name}</code>，查询内容是「{event.data.query}」。</p>}
          {event.kind === 'tool_denied' && <p>该版本的白名单未授权 <code>{event.data.call.name}</code>，步骤在执行工具前被拦截。</p>}
          {event.kind === 'tool_completed' && <>{event.data.evidence.length === 0 ? <p>手册中没有匹配证据。</p> : <ul>{event.data.evidence.map((item) => <li key={item.id}><code>{item.id}</code><p>{item.text}</p></li>)}</ul>}</>}
          {event.kind === 'run_completed' && <p>{event.data.text}</p>}
        </div>
        <details key={`${scenarioID}-${release}-${step}`}><summary>查看原始事件</summary><pre>{JSON.stringify(event, null, 2)}</pre></details>
        <div className="actions"><button className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>上一步</button><button className="btn primary" disabled={step + 1 === run.events.length} onClick={() => setStep(step + 1)}>下一步</button></div>
      </section>
      <section className="panel"><div className="panel-head"><h2>发布评估</h2><span className={`tag ${evaluation.passed ? '' : 'tag-failed'}`}>{evaluation.passed ? '通过' : '拒绝发布'}</span></div>
        <p>固定样本集 <code>{evaluation.dataset}</code></p><a href="#/tasks/agent-evaluation">评估通过后，练习核对回答依据 →</a>
        <ul className="evaluation-list">{evaluation.cases.map((item) => <li key={item.name}><div>{evalDescriptions[item.name] ?? item.name}<br /><code>{item.name}</code></div><span>{item.passed ? '通过' : '失败'}</span></li>)}</ul>
      </section>
    </div>
    <section className="panel replay-local"><h2>运行本机实验</h2><p>要提交自己的问题或验证 PostgreSQL 检查点、崩溃恢复和版本回滚，从项目根目录启动服务。</p>
      <pre>{'docker compose -f labs/agent-runtime/compose.yaml up --build --wait\nnpm --prefix web ci\nnpm --prefix web run build\nnpm --prefix web start'}</pre>
      <div className="actions"><a className="btn primary" href={guideURL('labs/agent-runtime/README.md')}>查看实验说明</a><a className="btn" href="http://127.0.0.1:4173/#/agent">打开本机实验 →</a></div>
    </section></>;
}

function Agent({ id }) {
  const [releases, setReleases] = useState([]);
  const [question, setQuestion] = useState('RabbitMQ 通知积压，怎样看 outbox？');
  const [release, setRelease] = useState('');
  const [lookup, setLookup] = useState(id || '');
  const [historyStatus, setHistoryStatus] = useState('');
  const [error, setError] = useState('');
  const [connectError, setConnectError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(null);

  async function loadReleases() {
    try { setReleases(await request('/api/agent/releases')); setConnectError(''); }
    catch (err) { setConnectError(err.message); }
  }
  useEffect(() => { void loadReleases(); }, []);
  useEffect(() => { setLookup(id || ''); }, [id]);

  async function submit(event) {
    event.preventDefault();
    const input = question.trim();
    if (!input || new TextEncoder().encode(input).length > 512) { setError('请输入问题，UTF-8 长度最多 512 字节。'); return; }
    setBusy(true); setError('');
    const options = post({ input, release });
    // 如果网络中断，原样重试沿用幂等键，避免创建两份任务。
    if (pending.current?.body !== options.body) pending.current = { body: options.body, key: crypto.randomUUID() };
    options.headers['Idempotency-Key'] = pending.current.key;
    try {
      const id = await requestRunID('/api/agent/runs', options);
      pending.current = null;
      location.hash = `/agent/${id}`;
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <><div className="page-head"><div><h1>Agent 实验</h1><p>提交订单故障，观察任务如何执行、检索并返回证据。</p></div><a className="subtle-link" href={guideURL('labs/agent-runtime/README.md')}>实验说明 ↗</a></div>
    {connectError && <div className="agent-offline"><Notice message={connectError} /><button className="btn" onClick={loadReleases}>重试连接</button></div>}
    {!id && <RuntimeOverview />}
    <form className="panel agent-form" onSubmit={submit}><h2>提交排查任务</h2><label htmlFor="question">排查问题</label><textarea id="question" rows="3" value={question} onChange={(event) => setQuestion(event.target.value)} required />
      <div className="agent-controls"><div><label htmlFor="release">执行版本</label><select id="release" value={release} onChange={(event) => setRelease(event.target.value)}>
        <option value="">默认版本{releases.find((item) => item.active) ? ` · ${releases.find((item) => item.active).id}` : ''}</option>
        {releases.map((item) => <option key={item.id} value={item.id}>{item.id}</option>)}
      </select></div><button className="btn primary" disabled={busy || !question.trim()}>{busy ? '提交中…' : '运行 Agent'} <span aria-hidden="true">→</span></button></div><Notice message={error} />
    </form>
    <form className="panel lookup" onSubmit={(event) => { event.preventDefault(); location.hash = `/agent/${lookup.trim()}`; }}><label htmlFor="lookup">查询已有任务</label><input id="lookup" value={lookup} onChange={(event) => setLookup(event.target.value)} placeholder="任务 ID" inputMode="numeric" pattern="[1-9][0-9]*" required /><button className="btn">查看任务</button></form>
    {id ? <><a className="back" href="#/agent">← 返回任务历史</a><RunTrace key={id} id={id} /></> :
      <RunHistory status={historyStatus} onStatusChange={setHistoryStatus} />}
  </>;
}

const milliseconds = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });

function RuntimeOverview() {
  const [view, setView] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    // 只在概览可见时读取，刷新或离开页面时取消上一次请求。
    request('/api/agent/runtime/overview', { signal: controller.signal })
      .then((next) => { if (!controller.signal.aborted) setView(next); })
      .catch((err) => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  return <section className="panel runtime-overview" aria-labelledby="runtime-overview-title">
    <div className="panel-head"><h2 id="runtime-overview-title">运行概览</h2>
      <button className="btn" disabled={loading} onClick={() => setRevision((value) => value + 1)}>刷新概览</button>
    </div>
    <Notice message={error} />
    {loading && <p role="status">正在读取运行概览…</p>}
    {view && <div className="runtime-grid">
      <div><h3>当前任务</h3>
        <dl className="runtime-stats"><div><dt>待领取</dt><dd>{view.queue.queued}</dd></div>
          <div><dt>运行中</dt><dd>{view.queue.running}</dd></div>
          <div><dt>租约过期</dt><dd className={view.queue.expiredLeases ? 'runtime-expired' : ''}>{view.queue.expiredLeases}</dd></div>
        </dl>
        {view.queue.oldestQueuedAt && <p>最早的待领取任务创建于 <time dateTime={view.queue.oldestQueuedAt}>{runDateFormat.format(new Date(view.queue.oldestQueuedAt))}</time></p>}
      </div>
      <div><h3>最近 {view.recent.hours} 小时</h3>
        <dl className="runtime-stats"><div><dt>成功</dt><dd>{view.recent.succeeded}</dd></div>
          <div><dt>失败</dt><dd>{view.recent.failed}</dd></div>
          <div><dt>取消</dt><dd>{view.recent.cancelled}</dd></div>
        </dl>
        {view.recent.durationSamples > 0 ? <p>完成耗时 P50 <strong>{milliseconds.format(view.recent.p50Ms)} ms</strong> · P95 <strong>{milliseconds.format(view.recent.p95Ms)} ms</strong>（{view.recent.durationSamples} 条）</p> : <p>暂无成功任务耗时。</p>}
      </div>
      <p className="runtime-snapshot">更新于 <time dateTime={view.asOf}>{runDateFormat.format(new Date(view.asOf))}</time></p>
    </div>}
  </section>;
}

function RunHistory({ status, onStatusChange }) {
  const [query, setQuery] = useState({ before: '' });
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ limit: '6' });
    if (status) params.set('status', status);
    if (query.before) params.set('before', query.before);
    setLoading(true);
    setError('');
    // 更换筛选或离开页面时丢弃旧请求，避免把两个筛选条件的结果混在一起。
    request(`/api/agent/runs?${params}`, { signal: controller.signal })
      .then((next) => {
        if (controller.signal.aborted) return;
        setPage((previous) => ({
          items: query.before && previous ? [...previous.items, ...next.items] : next.items,
          nextCursor: next.nextCursor,
        }));
      })
      .catch((err) => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, status]);

  function refresh() {
    setPage(null);
    setQuery({ before: '' });
  }

  return <section className="panel trace run-history" aria-labelledby="run-history-title">
    <div className="panel-head"><h2 id="run-history-title">任务历史</h2><button className="btn" onClick={refresh} disabled={loading}>刷新</button></div>
    <div className="history-filter"><label htmlFor="history-status">按状态筛选</label>
      <select id="history-status" value={status} onChange={(event) => { onStatusChange(event.target.value); refresh(); }}>
        <option value="">全部状态</option>
        {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
    <Notice message={error} />
    {page?.items.length === 0 && !loading && !error && <p className="history-note">没有符合条件的任务。</p>}
    {page?.items.length > 0 && <ul className="history-list">{page.items.map((run) => <li key={run.id}>
      <a className="history-row" href={`#/agent/${run.id}`}>
        <div><strong>{run.input}</strong><small>#{run.id} · {run.release} · <time dateTime={run.createdAt}>{runDateFormat.format(new Date(run.createdAt))}</time>{run.retryOf && ` · 重试自 #${run.retryOf}`}</small></div>
        <span className={`tag ${run.status === 'failed' ? 'tag-failed' : ''}`}>{statusLabels[run.status] ?? run.status}</span>
      </a>
    </li>)}</ul>}
    {loading && <p className="history-note" role="status">正在读取任务历史…</p>}
    {error ? <button className="btn" onClick={() => setQuery({ ...query })}>重试</button> : page?.nextCursor &&
      <button className="btn" onClick={() => setQuery({ before: page.nextCursor })} disabled={loading}>加载更早的任务</button>}
  </section>;
}

function RunTrace({ id }) {
  const [run, setRun] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [actionPending, setActionPending] = useState(false);
  const [actionError, setActionError] = useState('');
  useEffect(() => {
    if (!/^[1-9][0-9]*$/.test(id)) { setError('请输入有效的任务 ID。'); return; }
    const controller = new AbortController();
    let timer;
    let cursor = 0;
    setRun(null); setEvents([]); setError('');
    async function poll() {
      try {
        const options = { signal: controller.signal };
        const next = await request(`/api/agent/runs/${id}`, options);
        const append = await request(`/api/agent/runs/${id}/events?after=${cursor}`, options);
        if (controller.signal.aborted) return;
        if (append.length) { cursor = append.at(-1).seq; setEvents((previous) => [...previous, ...append]); }
        setRun(next);
        if (next.status === 'queued' || next.status === 'running') timer = setTimeout(poll, 650);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message === 'run_not_found' ? '找不到这条任务。' : err.message);
      }
    }
    // 轮询按事件序号增量读取，离开页面时取消请求并清理计时器。
    void poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [id, retry]);

  async function cancelRun() {
    setActionPending(true);
    setActionError('');
    try {
      await request(`/api/agent/runs/${id}/cancel`, { method: 'POST' });
      // 重新按顺序读状态和事件，让界面展示数据库确认的终态。
      setRetry((attempt) => attempt + 1);
    } catch (err) {
      if (err.message === 'run_already_finished') {
        setActionError('任务刚刚结束，已读取最终状态。');
        setRetry((attempt) => attempt + 1);
      } else {
        setActionError(err.message);
      }
    } finally {
      setActionPending(false);
    }
  }

  async function retryRun() {
    setActionPending(true);
    setActionError('');
    const source = location.hash;
    try {
      const nextID = await requestRunID(`/api/agent/runs/${id}/retry`, { method: 'POST' });
      if (location.hash === source) location.hash = `/agent/${nextID}`;
    } catch (err) {
      setActionError(err.message === 'retry_release_unavailable' ? '原任务的版本已不可用，无法创建重试。' : err.message);
    } finally {
      setActionPending(false);
    }
  }

  const canCancel = run?.status === 'queued' || run?.status === 'running';
  const canRetry = run?.status === 'failed' || run?.status === 'cancelled';
  return <section className="panel trace"><div className="panel-head"><h2>任务 #{id}</h2>{run && <div className="trace-actions">
    <span className="tag" role="status">{statusLabels[run.status] ?? run.status}</span>
    {canCancel && <button className="btn" disabled={actionPending} onClick={cancelRun}>{actionPending ? '取消中…' : '取消任务'}</button>}
    {canRetry && <button className="btn" disabled={actionPending} onClick={retryRun}>{actionPending ? '正在重试…' : '重试任务'}</button>}
  </div>}</div>
    <Notice message={actionError} />
    <Notice message={error} />{error && <button className="btn" onClick={() => setRetry(retry + 1)}>重新读取</button>}
    {!run && !error && <p role="status">正在读取任务事件…</p>}
    {run && <><p className="run-line">{run.input} <code>{run.release}</code></p>
      {run.retryOf && <p><a className="subtle-link" href={`#/agent/${run.retryOf}`}>重试自任务 #{run.retryOf} ↗</a></p>}
      {run.state.answer && <div className="answer"><h3>排查结果</h3><p>{run.state.answer.text}</p>{run.state.answer.citations.map((citation) => <span className="tag" key={citation}>{citation}</span>)}</div>}
      {run.state.error && <Notice message={`执行失败（${run.state.error}）`} />}
      <ol className="events">{events.map((event) => <li key={event.seq}><details><summary><span className="event-seq">{event.seq}</span>{eventLabels[event.kind] ?? event.kind}<code>{event.kind}</code></summary><pre>{JSON.stringify(event.data, null, 2)}</pre></details></li>)}</ol>
    </>}
  </section>;
}

function renderGuide(document, sourceId) {
  // Markdown 默认转义 HTML。仅将项目内相对链接改写为工作台中的材料链接。
  const md = new document.MarkdownIt();
  md.renderer.rules.link_open = (tokens, index, options, _env, renderer) => {
    const token = tokens[index];
    const href = token.attrGet('href');
    // 逐日讲义也在 GitHub 阅读。工作台内打开同一课程时，继续使用当前环境的学习记录。
    const lesson = href?.match(/^https:\/\/wohaidingdezhu\.github\.io\/study-go\/(#\/tasks\/[a-z0-9-]+)$/);
    if (lesson) token.attrSet('href', lesson[1]);
    else if (document.path === videoGuidePath && href?.startsWith('https://')) {
      // 看视频时保留当前答题现场，回到原标签页就能接着练。
      token.attrSet('target', '_blank');
      token.attrSet('rel', 'noopener noreferrer');
    }
    else if (href && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) {
      const url = new URL(href, `http://local/${document.path}`);
      token.attrSet('href', guideURL(decodeURIComponent(url.pathname.slice(1)), decodeURIComponent(url.hash.slice(1)), sourceId));
    }
    return renderer.renderToken(tokens, index, options);
  };
  md.renderer.rules.heading_open = (tokens, index, options, _env, renderer) => {
    const title = guideHeading(tokens[index + 1].content);
    tokens[index].attrSet('id', title);
    return renderer.renderToken(tokens, index, options);
  };
  return md.render(document.text);
}

// 讲义内容与解析器并行加载。查看 Go/Java 源码时不会下载 Markdown 解析器。
async function readMaterial(path, signal) {
  const [document, parser] = await Promise.all([
    request(`/api/guide?path=${encodeURIComponent(path)}`, { signal }),
    path.endsWith('.md') ? import('markdown-it') : null,
  ]);
  return { ...document, MarkdownIt: parser?.default };
}

// 同一份视频清单覆盖全部课程。共享进行中的请求，失败后下次展开可重新请求。
let videoRequest;
function useGuide(path) {
  const [content, setContent] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const pending = path === videoGuidePath
      ? videoRequest ??= readMaterial(path).catch(err => { videoRequest = undefined; throw err; })
      : readMaterial(path, signal);
    pending.then(value => { if (!signal.aborted) setContent(value); })
      .catch(err => { if (!signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [path]);
  return { content, error };
}

function LessonVideo({ day, task }) {
  // 只有展开时才加载选看材料。关闭后可以继续做题，外部网站不会自动加载。
  const [open, setOpen] = useState(false);
  return <details className="course-stage lesson-video" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Day {day} 配套视频与自测 · 选看</summary>
    {open && <VideoExcerpt day={day} task={task} />}
  </details>;
}

function VideoExcerpt({ day, task }) {
  const { content, error } = useGuide(videoGuidePath);
  const html = useMemo(() => {
    const text = content && dailyVideo(content.text, day, task.id);
    return text && renderGuide({ ...content, text }, task.id);
  }, [content, day, task.id]);
  return <div className="prose">
    {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> :
      <p role="status">{error || (content ? '本课视频暂未匹配，请查看完整清单。' : '正在读取本课视频…')}</p>}
    <a className="subtle-link" href={guideURL(videoGuidePath, '', task.id)}>查看完整视频清单 →</a>
  </div>;
}

function Guide({ path, at, sourceTask, sourceChapter, practice }) {
  const { content, error } = useGuide(path);
  const html = useMemo(() => content?.type === '.md' && renderGuide(content, sourceTask?.id), [content, sourceTask?.id]);
  useEffect(() => { if (content?.type === '.md' && at) document.getElementById(at)?.scrollIntoView(); }, [content, at]);
  return <>{sourceChapter ? <a className="back" href={chapterURL(sourceChapter.id, practice)}>← 回到第 {sourceChapter.number} 章 · {sourceChapter.title}</a> : sourceTask ? <a className="back" href={`#/tasks/${sourceTask.id}`}>← 返回练习：{sourceTask.title}</a> : path === roadmapPath ? <a className="back" href="#/tasks/read-product">从第一课开始：查询商品 →</a> : path.startsWith('docs/concepts-') ? <a className="back" href="#/concepts">← 回到概念课</a> : <a className="back" href="#/tasks">← 全部课程</a>}<Notice message={error} />
    {content ? <article className="panel prose">{content.type === '.md' ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <SourceGuide content={content} at={at} />}</article> : !error && <p role="status">正在读取学习材料…</p>}
  </>;
}
