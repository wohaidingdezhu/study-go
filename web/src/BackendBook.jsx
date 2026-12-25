import { Suspense, useEffect, useRef, useState } from 'react';
import { bookmarkKey, chapters, chapterForTask, chapterURL, lastChapter } from './backend-book.js';
import BookDiagram from './BookDiagram.jsx';
import { chapterTerms } from './chapter-terms.js';
import { textbook } from './backend-text.js';
import { lazyPage } from './navigation.jsx';
import { sqlSteps } from './sql-course.js';

const SqlLesson = lazyPage(() => import('./SqlLesson.jsx'));
const BookDictionary = lazyPage(() => import('./BookDictionary.jsx'));

function DictionaryButton({ terms }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  return <>
    <button className="lookup" onClick={() => { setOpen(true); dialog.current.showModal(); }}>查名词</button>
    <dialog className="dictionary" aria-labelledby="dictionary-title" ref={dialog} onClose={() => setOpen(false)}>
      <div className="panel-head"><h2 id="dictionary-title">查名词</h2>
        <button className="btn" onClick={() => dialog.current.close()}>回到正文</button>
      </div>
      {open && <Suspense fallback={<p role="status">正在打开词典…</p>}><BookDictionary terms={terms} /></Suspense>}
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

export default function BackendBook({ topic, from, at, guideURL }) {
  // 显式链接优先，目录入口才恢复书签。浏览器后退时也能回到确定的章节。
  const chapter = topic ? chapters.find(item => item.id === topic) : lastChapter();
  const sql = chapter?.id === 'sql-start';
  const position = sql ? Math.max(0, sqlSteps.findIndex(([key]) => key === (topic ? at : chapter.at))) : 0;
  const step = position ? sqlSteps[position][0] : null;
  const taskId = chapterForTask(from) ? from : null;
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    if (!chapter) return;
    if (!topic) history.replaceState(history.state, '', chapterURL(chapter.id, taskId, step));
    try { localStorage.setItem(bookmarkKey, step ? chapter.id + '/' + step : chapter.id); }
    catch { setTemporary(true); }
  }, [chapter, topic, taskId, step]);
  if (!chapter) return <section className="panel"><h1>没有找到这一章</h1><a className="btn" href={chapterURL(chapters[0].id, taskId)}>从第一章开始</a></section>;
  const { title, lead, sample, tables, sections, source, takeaway } = textbook[chapter.id];
  const terms = chapterTerms[chapter.id];
  const previous = chapters[chapter.number - 2];
  const next = chapters[chapter.number];
  const sqlLink = index => chapterURL('sql-start', taskId, sqlSteps[index][0]);
  return <main className="reader">
    <header className="reader-bar">
      <strong>后端基础</strong>
      <DictionaryButton key={chapter.id} terms={terms} />
      {taskId ? <a href={'#/tasks/' + taskId}>返回原练习 →</a> : <a href="#/today">更多课程 →</a>}
    </header>
    <div className="reader-links" aria-label="快速跳转">
      <details key={chapter.id}>
        <summary>目录</summary>
        <div>{chapters.map(item => <a key={item.id} href={chapterURL(item.id, taskId)}
          aria-current={item.id === chapter.id ? 'page' : undefined}>{item.number}. {item.title}</a>)}</div>
      </details>
      <a href={chapterURL('sql-start', taskId)}>SQL 入门</a>
      <a href={chapterURL('go', taskId)}>Go 入门</a>
      <a href={chapterURL('model', taskId)}>AI Agent 入门</a>
    </div>
    {temporary && <p role="status">浏览器未能保存阅读位置，可以收藏本页。</p>}
    <article className="panel book-page" key={step || chapter.id}>
      <span className="tag">第 {chapter.number} / {chapters.length} 章 · {chapter.title}</span>
      {sql && <label className="sql-menu">
        <select aria-label="SQL 小节目录" value={position} onChange={event => { location.hash = sqlLink(Number(event.target.value)); }}>
          {sqlSteps.map(([key, label], index) => <option key={key} value={index}>{index + 1} / {sqlSteps.length} · {label}</option>)}
        </select>
      </label>}
      {step ? <Suspense fallback={<p role="status">正在打开 SQL 图解…</p>}><SqlLesson step={step} /></Suspense> : <>
        <h1>{title}</h1>
        <BookDiagram topic={chapter.id} tables={tables} />
        {sql && <a className="subtle-link" href={sqlLink(1)}>读懂这张表了，看看第一条 SQL →</a>}
        <ChapterIntroduction terms={terms} />
        <p>{lead}</p>
        {sample && <pre><code>{sample}</code></pre>}
        {sections.map(([heading, text, code]) => <section key={heading}>
          <h2>{heading}</h2><p>{text}</p>{code && <pre><code>{code}</code></pre>}
        </section>)}
        <p className="book-summary"><strong>记住这一点</strong>{takeaway}</p>
      </>}
      <div className="actions">
        {step ? <a className="subtle-link" href={sqlLink(position - 1)}>← 上一步</a> : previous && <a className="subtle-link" href={chapterURL(previous.id, taskId)}>← 上一章</a>}
        {sql && position + 1 < sqlSteps.length
          ? <a className="btn primary" href={sqlLink(position + 1)}>下一步 · {sqlSteps[position + 1][1]} →</a>
          : next ? <a className="btn primary" href={chapterURL(next.id, taskId)}>下一章 · {next.title} →</a>
          : <a className="btn primary" href="#/tasks/agent-loop">继续看 Agent 演示 →</a>}
      </div>
      {!step && source && <a className="subtle-link book-source" href={guideURL(source[0], '', 'basics-' + chapter.id, taskId)}>项目原文 · {source[1]} ↗</a>}
    </article>
  </main>;
}
