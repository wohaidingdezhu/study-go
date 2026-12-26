import { useState } from 'react';
import { topicTerms } from './topics/content.js';
import { searchTerms } from './glossary.js';

// 只显示定义和项目例子，关闭对话框后保留刚才的阅读位置。
export default function BookDictionary({ terms: chapterTerms, group }) {
  // 专题沿用词典里的同一份解释，优先列出当前方向的术语。
  const terms = group ? topicTerms(group.topics[0][0]) : chapterTerms;
  const [query, setQuery] = useState('');
  // 点“表”时直接看本章的表，避免同时列出“映射表”等含有同一个字的词条。
  const term = terms.find(([name]) => name === query.trim());
  const results = term ? [{ title: '本章名词', terms: [term] }] : query.trim() ? searchTerms(query) : [];
  return <>
    <input aria-label="查找概念" type="search" value={query}
      placeholder="输入中文或英文，例如变量、Agent" onChange={event => setQuery(event.target.value)} />
    {!query.trim() && <div className="actions" aria-label="本章名词">{terms.map(([name]) =>
      <button className="btn" key={name} onClick={() => setQuery(name)}>{name}</button>)}</div>}
    {query.trim() && !results.length && <p role="status">还没有收录这个词，试试缩短关键词。</p>}
    {results.map(section => <dl key={section.title}>{section.terms.map(([name, english, meaning, example]) =>
      <div key={name}><dt><strong>{name}</strong> · {english}</dt><dd>{meaning}</dd><dd className="muted">{example}</dd></div>)}</dl>)}
    <a className="subtle-link" href="#/concepts/glossary">浏览完整词典 →</a>
  </>;
}
