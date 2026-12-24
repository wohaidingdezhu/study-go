import { Suspense, useEffect, useRef, useState } from 'react';
import { bookmarkKey, chapters, chapterForTask, chapterURL, lastChapter } from './backend-book.js';
import { chapterTerms } from './chapter-terms.js';
import { textbook } from './backend-text.js';
import { lazyPage } from './navigation.jsx';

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
    <div className="intro-heading"><strong>先认识这几个词</strong><span>点开看例子</span></div>
    {terms.map(([name, english, meaning, example]) =>
      <details key={name}>
        <summary><strong>{name}</strong>{meaning}</summary>
        <div><span lang="en">{english}</span>{example}</div>
      </details>)}
  </section>;
}

export default function BackendBook({ topic, from, guideURL }) {
  // 显式链接优先，目录入口才恢复书签。浏览器后退时也能回到确定的章节。
  const chapter = topic ? chapters.find(item => item.id === topic) : lastChapter();
  const taskId = chapterForTask(from) ? from : null;
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    if (!chapter) return;
    if (!topic) history.replaceState(history.state, '', chapterURL(chapter.id, taskId));
    try { localStorage.setItem(bookmarkKey, chapter.id); }
    catch { setTemporary(true); }
  }, [chapter, topic, taskId]);
  if (!chapter) return <section className="panel"><h1>没有找到这一章</h1><a className="btn" href={chapterURL(chapters[0].id, taskId)}>从第一章开始</a></section>;
  const { title, lead, flow, sample, tables, sections, source, takeaway } = textbook[chapter.id];
  const terms = chapterTerms[chapter.id];
  const previous = chapters[chapter.number - 2];
  const next = chapters[chapter.number];
  return <main className="reader">
    <header className="reader-bar">
      <strong>后端基础</strong>
      <DictionaryButton key={chapter.id} terms={terms} />
      {taskId ? <a href={'#/tasks/' + taskId}>返回原练习 →</a> : <a href="#/today">进入练习 →</a>}
    </header>
    <div className="reader-links" aria-label="快速跳转">
      <details key={chapter.id}>
        <summary>目录</summary>
        <div>{chapters.map(item => <a key={item.id} href={chapterURL(item.id, taskId)}
          aria-current={item === chapter ? 'page' : undefined}>{item.number}. {item.title}</a>)}</div>
      </details>
      <a href={chapterURL('overview', taskId)}>从头读</a>
      <a href={chapterURL('go', taskId)}>Go 入门</a>
      <a href={chapterURL('model', taskId)}>AI Agent 入门</a>
    </div>
    {temporary && <p role="status">浏览器未能保存阅读位置，可以收藏本页。</p>}
    <article className="panel book-page" key={chapter.id}>
      <span className="tag">第 {chapter.number} / {chapters.length} 章 · {chapter.title}</span>
      <h1>{title}</h1>
      <ChapterIntroduction terms={terms} />
      <p>{lead}</p>
      {flow && <ol className="concept-flow" aria-label="按顺序读图">{flow.map(([name, text]) =>
        <li key={name + text}><strong>{name}</strong><span>{text}</span></li>)}</ol>}
      {sample && <pre><code>{sample}</code></pre>}
      {tables?.map(([caption, headers, values]) => <table key={caption}><caption>{caption}</caption>
        <thead><tr>{headers.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
        <tbody><tr>{values.map((value, index) => <td key={headers[index]}>{value}</td>)}</tr></tbody>
      </table>)}
      {sections.map(([heading, text, code]) => <section key={heading}>
        <h2>{heading}</h2><p>{text}</p>{code && <pre><code>{code}</code></pre>}
      </section>)}
      <p className="book-summary"><strong>记住这一点</strong>{takeaway}</p>
      <div className="actions">
        {previous && <a className="subtle-link" href={chapterURL(previous.id, taskId)}>← 上一章</a>}
        {next ? <a className="btn primary" href={chapterURL(next.id, taskId)}>下一章 · {next.title} →</a>
          : <a className="btn primary" href="#/today">进入 Agent 练习 →</a>}
      </div>
      {source && <a className="subtle-link book-source" href={guideURL(source[0], '', 'basics-' + chapter.id, taskId)}>项目原文 · {source[1]} ↗</a>}
    </article>
  </main>;
}
