import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';
import { sections } from './glossary.js';

function GlossarySection({ section, guideURL }) {
  const [practicing, setPracticing] = useState(false);
  const drill = section.drill;
  // 闭卷时收起定义，回看时仍保留原来的搜索和环节。
  return <section className="panel lesson-panel"><h2>{section.title}</h2>
    <button className="btn" aria-pressed={practicing} onClick={() => setPracticing(!practicing)}>
      {practicing ? '回看词条' : '合上词条，做一道题'}</button>
    {practicing ? <ConceptQuestion lesson={drill}>
      <a className="subtle-link" href={`#/tasks/${drill.task}`}>{drill.action} →</a>
    </ConceptQuestion> : <dl>{section.terms.map(([name, english, definition, example]) => <div key={name}>
      <dt><strong>{name}</strong> <span className="muted" lang="en">{english}</span></dt>
      <dd>{definition}</dd><dd className="muted">项目例子：{example}</dd>
    </div>)}</dl>}
    <a className="subtle-link" href={guideURL('docs/concepts-' + section.chapter + '.md', section.heading.toLowerCase().replaceAll(' ', '-'))}>
      跟着项目读：{section.heading} →</a>
  </section>;
}

export default function Glossary({ guideURL }) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState(sections[0].title);
  const keyword = query.trim().normalize('NFKC').toLowerCase();
  // 浏览时只展开一个场景。搜索覆盖所有场景，刚学到缩写的读者也能查到全称。
  const results = keyword
    ? sections.map(section => ({
      ...section,
      terms: section.terms.filter(([name, english]) => {
        const aliases = english.toLowerCase().split(' · ');
        // 从英文词首匹配，查 ACK 时不会把 rollback 一并列出来。
        return name.toLowerCase().includes(keyword) || aliases.some(alias =>
          alias.startsWith(keyword) || alias.split(/[\s-]+/).some(word => word.startsWith(keyword)));
      }),
    })).filter(section => section.terms.length)
    : sections.filter(section => section.title === topic);
  const count = results.reduce((sum, section) => sum + section.terms.length, 0);

  return <div className="lesson-column glossary">
    <a className="back" href="#/concepts">← 回到概念课</a>
    <div className="page-head"><div><h1>后端与 Agent 名词词典</h1>
      <p>用中文、英文或缩写查词，也可以按一笔订单经过的步骤浏览。</p></div></div>
    <div className="panel">
      <label htmlFor="glossary-search">查名词</label>
      <input id="glossary-search" type="search" placeholder="例如：事务、ACK、checkpoint"
        value={query} onChange={event => setQuery(event.target.value)} />
      {!keyword && <><label htmlFor="glossary-topic">按项目环节浏览</label>
        <select id="glossary-topic" value={topic} onChange={event => setTopic(event.target.value)}>
          {sections.map(section => <option key={section.title}>{section.title}</option>)}
        </select></>}
      <p role="status" className="muted">{count ? `共 ${count} 个词条` : '没有找到这个名词，试试较短的中文或英文关键词。'}</p>
      {keyword && <button className="btn" onClick={() => setQuery('')}>清除搜索，按环节浏览</button>}
    </div>
    {results.map(section => <GlossarySection key={section.title + ':' + keyword} section={section} guideURL={guideURL} />)}
  </div>;
}
