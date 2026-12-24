import { useState } from 'react';
import { searchTerms } from './glossary.js';

// 只显示定义和项目例子，关闭对话框后保留刚才的阅读位置。
export default function BookDictionary() {
  const [query, setQuery] = useState('');
  const results = query.trim() ? searchTerms(query) : [];
  return <>
    <input aria-label="查找概念" type="search" autoFocus value={query}
      placeholder="输入中文或英文，例如变量、Agent" onChange={event => setQuery(event.target.value)} />
    {!query.trim() && <div className="actions">{['后端', '变量', '函数', '微服务', '分布式', 'Agent'].map(word =>
      <button className="btn" key={word} onClick={() => setQuery(word)}>{word}</button>)}</div>}
    {query.trim() && !results.length && <p role="status">还没有收录这个词，试试缩短关键词。</p>}
    {results.map(section => <dl key={section.title}>{section.terms.map(([name, english, meaning, example]) =>
      <div key={name}><dt><strong>{name}</strong> · {english}</dt><dd>{meaning}</dd><dd className="muted">{example}</dd></div>)}</dl>)}
    <a className="subtle-link" href="#/concepts/glossary">浏览完整词典 →</a>
  </>;
}
