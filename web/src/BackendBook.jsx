import { Suspense, useEffect, useRef, useState } from 'react';
import { bookOrigin, bookmarkKey, lastVideoPosition, videoBookmark, chapters, chapterURL, languageNames } from './backend-book.js';
import BookDiagram from './BookDiagram.jsx';
import { chapterTerms } from './chapter-terms.js';
import { textbook } from './backend-text.js';
import { lazyPage } from './navigation.jsx';
import { BookTabs, CourseLinks } from './StudyShell.jsx';
import { groups, groupForStep } from './topics/catalog.js';

const GoVideoLesson = lazyPage(() => import('./GoVideoLesson.jsx'));
const TopicPage = lazyPage(() => import('./topics/TopicPage.jsx'));
const LanguageLesson = lazyPage(() => import('./LanguageLesson.jsx'));
const SqlLesson = lazyPage(() => import('./SqlLesson.jsx'));
const BookDictionary = lazyPage(() => import('./BookDictionary.jsx'));

function DictionaryButton({ terms, group }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  return <>
    <button className="lookup" onClick={() => { setOpen(true); dialog.current.showModal(); }}>查名词</button>
    <dialog className="dictionary" aria-labelledby="dictionary-title" ref={dialog} onClose={() => setOpen(false)}>
      <div className="panel-head"><h2 id="dictionary-title">查名词</h2>
        <button className="btn" onClick={() => dialog.current.close()}>回到正文</button>
      </div>
      {open && <Suspense fallback={<p role="status">正在打开词典…</p>}><BookDictionary terms={terms} group={group} /></Suspense>}
    </dialog>
  </>;
}

// 定义默认可见。点开某个词只多显示该词的英文和例子，不离开正文或写入答题进度。
function ChapterIntroduction({ terms }) {
  return <section className="chapter-intro" aria-label="本章核心概念">
    <div className="intro-heading"><strong>图里的关键词</strong><span>点开看例子</span></div>
    {terms.map(([name, english, meaning, example]) =>
      <details key={name}>
        <summary><strong>{name}</strong>{meaning}</summary>
        <div><span lang="en">{english}</span>{example}</div>
      </details>)}
  </section>;
}

function TopicLinks({ group, taskId }) {
  return <section className="topic-group">
    <h2>{group.title}</h2><p>{group.intro}</p>
    <div>{group.topics.map(([id, name], index) => <a key={id} href={chapterURL('advanced', taskId, id)}>
      <span>{index + 1}</span>{name}</a>)}</div>
  </section>;
}

export function ReaderTools({ reading: { chapter, taskId, step } }) {
  return <div className="reader-tools">
    {chapter && <DictionaryButton key={chapter.id + (step || '')} terms={chapterTerms[chapter.id]}
      group={chapter.id === 'advanced' && groupForStep(step)} />}
    {taskId && <a href={'#/tasks/' + taskId}>返回原练习 →</a>}
    {chapter?.id !== 'advanced' && <a className="mobile-topics" href={chapterURL('advanced', taskId)}>专题图解</a>}
  </div>;
}

export default function BackendBook({ reading, route, guideURL, onCaseChange }) {
  const { chapter, steps, step, index, taskId, caseId, part } = reading;
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    if (!chapter) return;
    if (!route.detail || (part && !location.hash.includes('at='))) {
      history.replaceState(history.state, '', chapterURL(chapter.id, taskId, step || (chapter.id === 'go' ? 'start' : null), caseId));
    }
    try {
      // 首页直接打开 Go，单独记分集，避免覆盖用户上次读的 SQL、Java 等教材位置。
      if (part) localStorage.setItem(videoBookmark, [step, caseId].filter(Boolean).join('/'));
      else localStorage.setItem(bookmarkKey, [chapter.id, step, caseId].filter(Boolean).join('/'));
    }
    catch { setTemporary(true); }
  }, [chapter, route.detail, taskId, step, caseId, part]);
  if (!chapter) return <section className="panel"><h1>没有找到这一章</h1><a className="btn" href={chapterURL(chapters[0].id, taskId)}>从第一章开始</a></section>;
  if (part) return <Suspense fallback={<p role="status" className="canvas">正在打开 Go 代码…</p>}>
    <GoVideoLesson key={part} part={part} caseId={caseId} onCaseChange={onCaseChange} taskId={taskId} guideURL={guideURL} temporary={temporary} />
  </Suspense>;
  const { title, lead, sample, tables, sections, source, takeaway } = textbook[chapter.id];
  const previous = chapters[chapter.number - 2];
  const next = chapters[chapter.number];
  const link = i => chapterURL(chapter.id, taskId, steps[i][0]);
  const language = languageNames[chapter.id];
  const other = chapter.id === 'go' ? 'java' : 'go';
  const savedVideo = chapter.id === 'go' ? lastVideoPosition() : null;
  const textbookURL = item => chapterURL(item.id, taskId, item.id === 'go' ? 'start' : null);
  const sql = chapter.id === 'sql-start';
  const topics = chapter.id === 'advanced';
  const group = topics ? groupForStep(step) : groups.find(item => item.related.includes(chapter.id));
  const position = topics && group ? group.topics.findIndex(([id]) => id === step) : -1;
  const topicURL = i => chapterURL('advanced', taskId, group.topics[i][0]);
  return <div className="reader">
    <div className="reader-links" aria-label="快速跳转">
      <details key={chapter.id + index}>
        <summary>目录</summary>
        <div>{chapters.map(item => <a key={item.id} href={textbookURL(item)}
          aria-current={item.id === chapter.id ? 'page' : undefined}>{item.number}. {item.title}</a>)}</div>
      </details>
      <BookTabs route={route} />
      <CourseLinks reading={reading} />
    </div>
    {temporary && <p role="status">浏览器未能保存阅读位置，可以收藏本页。</p>}
    <article className="panel book-page" key={language ? index : chapter.id + index}>
      <div className="reader-heading">
        <span className="tag">第 {chapter.number} / {chapters.length} 章 · {chapter.title}</span>
        {topics && step && <a className="subtle-link" href={chapterURL('advanced', taskId)}>全部专题 ↑</a>}
        {language && <a className="subtle-link compare-language" href={chapterURL(other, taskId, step || 'start')}>对照 {languageNames[other]} 写法 ⇄</a>}
      </div>
      {savedVideo && <a className="go-course-link" href={chapterURL('go', taskId, savedVideo.step, savedVideo.caseId)}>
        <strong>跟着 B 站学 Go · {savedVideo.step === 'p01' && !savedVideo.caseId ? '34 集' : '继续 ' + savedVideo.step.toUpperCase()} →</strong>
        <span>枫枫讲Go语言 · 分集图解、中文注释与运行示例</span>
      </a>}
      {topics && step && <label className="chapter-picker">
        <select aria-label={group.title + ' 专题目录'} value={position} onChange={event => { location.hash = topicURL(Number(event.target.value)); }}>
          {group.topics.map(([key, label], i) => <option key={key} value={i}>{group.title} · {i + 1} / {group.topics.length} · {label}</option>)}
        </select>
      </label>}
      {!topics && steps && <label className="chapter-picker">
        <select aria-label={(language || 'SQL') + ' 小节目录'} value={index} onChange={event => { location.hash = link(Number(event.target.value)); }}>
          {steps.map(([key, label], i) => <option key={key} value={i}>{i + 1} / {steps.length} · {label}</option>)}
        </select>
      </label>}
      {step ? <Suspense fallback={<p role="status">正在打开图解…</p>}>
        {topics ? <TopicPage caseId={caseId} onCaseChange={onCaseChange} group={group} position={position} taskId={taskId} /> : sql ? <SqlLesson step={step} /> : <LanguageLesson language={chapter.id} step={step} taskId={taskId} />}
      </Suspense> : <>
        <h1>{title}</h1>
        {topics && <p>{lead}</p>}
        {topics && <div className="topic-index">{groups.map(item => <TopicLinks key={item.id} group={item} taskId={taskId} />)}</div>}
        <BookDiagram topic={chapter.id} tables={tables} />
        {sql && <a className="subtle-link" href={link(1)}>读懂这张表了，看看第一条 SQL →</a>}
        <ChapterIntroduction terms={chapterTerms[chapter.id]} />
        {!topics && <p>{lead}</p>}
        {sample && <pre><code>{sample}</code></pre>}
        {sections.map(([heading, text, code]) => <section key={heading}>
          <h2>{heading}</h2><p>{text}</p>{code && <pre><code>{code}</code></pre>}
        </section>)}
        <p className="book-summary"><strong>记住这一点</strong>{takeaway}</p>
      </>}
      {(['transaction', 'retry'].includes(chapter.id) || (sql && step === 'rollback')) &&
        <a className="book-demo subtle-link" href={chapterURL('advanced', taskId, 'order-state', step === 'rollback' ? 'fault' : null)}>
          动手试一笔订单 · 取消两次，库存会多加吗？ →
        </a>}
      {!topics && group && (!step || index === steps.length - 1) && <details className="topic-more">
        <summary>继续深入 · {group.title} 的 {group.topics.length} 个专题</summary>
        <TopicLinks group={group} taskId={taskId} />
      </details>}
      {topics ? <div className="actions">
        {position > 0 ? <a className="subtle-link" href={topicURL(position - 1)}>← 上一节</a>
          : <a className="subtle-link" href={chapterURL(step ? 'advanced' : previous.id, taskId)}>← {step ? '专题目录' : '上一章'}</a>}
        {!step ? <a className="btn primary" href={link(1)}>先看模型调用 →</a>
          : position + 1 < group.topics.length ? <a className="btn primary" href={topicURL(position + 1)}>下一节 · {group.topics[position + 1][1]} →</a>
          : <a className="btn primary" href={chapterURL('advanced', taskId)}>选下一个专题 →</a>}
      </div> : <div className="actions">
        {step ? <a className="subtle-link" href={link(index - 1)}>← 上一步</a> : previous && <a className="subtle-link" href={textbookURL(previous)}>← 上一章</a>}
        {steps && index + 1 < steps.length
          ? <a className="btn primary" href={link(index + 1)}>下一步 · {steps[index + 1][1]} →</a>
          : next ? <a className="btn primary" href={textbookURL(next)}>下一章 · {next.title} →</a>
          : <a className="btn primary" href="#/tasks/agent-loop">继续看 Agent 演示 →</a>}
      </div>}
      {chapter.id === 'agent' && <a className="book-demo subtle-link" href="#/tasks/agent-loop">看 Agent 执行演示 →</a>}
      {!step && source && <a className="subtle-link book-source" href={guideURL(source[0], '', bookOrigin(chapter.id), taskId)}>项目原文 · {source[1]} ↗</a>}
    </article>
  </div>;
}
