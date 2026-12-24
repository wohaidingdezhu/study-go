import { Suspense, useEffect, useRef, useState } from 'react';
import { bookmarkKey, chapters, chapterURL, lastChapter } from './backend-book.js';
import { textbook } from './backend-text.js';
import { lazyPage } from './navigation.jsx';

const BookDictionary = lazyPage(() => import('./BookDictionary.jsx'));

function DictionaryButton() {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  return <>
    <button className="lookup" onClick={() => { setOpen(true); dialog.current.showModal(); }}>查名词</button>
    <dialog className="dictionary" aria-labelledby="dictionary-title" ref={dialog} onClose={() => setOpen(false)}>
      <div className="panel-head"><h2 id="dictionary-title">查名词</h2>
        <button className="btn" onClick={() => dialog.current.close()}>回到正文</button>
      </div>
      {open && <Suspense fallback={<p role="status">正在打开词典…</p>}><BookDictionary /></Suspense>}
    </dialog>
  </>;
}

export default function BackendBook({ topic, guideURL }) {
  // 显式链接优先，目录入口才恢复书签。浏览器后退时也能回到确定的章节。
  const chapter = topic ? chapters.find(item => item.id === topic) : lastChapter();
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    if (!chapter) return;
    if (!topic) history.replaceState(history.state, '', chapterURL(chapter));
    try { localStorage.setItem(bookmarkKey, chapter.id); }
    catch { setTemporary(true); }
  }, [chapter, topic]);
  if (!chapter) return <section className="panel"><h1>没有找到这一章</h1><a className="btn" href={chapterURL(chapters[0])}>从第一章开始</a></section>;
  const { title, lead, flow, sample, tables, sections, source, takeaway } = textbook[chapter.id];
  const previous = chapters[chapter.number - 2];
  const next = chapters[chapter.number];
  return <main className="reader">
    <header className="reader-bar">
      <strong>后端基础</strong>
      <DictionaryButton key={chapter.id} />
      <a href="#/today">进入练习 →</a>
    </header>
    <div className="reader-links" aria-label="快速跳转">
      <details key={chapter.id}>
        <summary>目录</summary>
        <div>{chapters.map(item => <a key={item.id} href={chapterURL(item)}
          aria-current={item === chapter ? 'page' : undefined}>{item.number}. {item.title}</a>)}</div>
      </details>
      <a href="#/basics/overview">从头读</a>
      <a href="#/basics/go">Go 入门</a>
      <a href="#/basics/model">AI Agent 入门</a>
    </div>
    {temporary && <p role="status">浏览器未能保存阅读位置，可以收藏本页。</p>}
    <article className="panel book-page" key={chapter.id}>
      <span className="tag">第 {chapter.number} / {chapters.length} 章 · {chapter.title}</span>
      <h1>{title}</h1><p>{lead}</p>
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
        {previous && <a className="subtle-link" href={chapterURL(previous)}>← 上一章</a>}
        {next ? <a className="btn primary" href={chapterURL(next)}>下一章 · {next.title} →</a>
          : <a className="btn primary" href="#/today">进入 Agent 练习 →</a>}
      </div>
      {source && <a className="subtle-link book-source" href={guideURL(source[0], '', 'basics-' + chapter.id)}>项目原文 · {source[1]} ↗</a>}
    </article>
  </main>;
}
