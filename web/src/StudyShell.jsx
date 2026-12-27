import { Fragment } from 'react';
import { chapterURL, languageNames } from './backend-book.js';
import { guideURL } from './navigation.jsx';

const navigation = [
  ['today', '◈', '今日学习'], ['basics', '◇', '后端基础'], ['roadmap', '▦', '12 周路线'],
  ['tasks', '▤', '全部课程'], ['review', '↻', '复习卡片'], ['agent', '>_', 'Agent 实验'],
];
const courses = [
  ['go', 'Go 入门', ['function', 'handler']],
  ['java', 'Java 入门', []],
  ['sql-start', 'SQL 入门', ['sql']],
  ['model', 'AI Agent 入门', ['agent-intro', 'agent']],
  ['advanced', 'AI 全栈实战', [], 'shop-model'],
  ['advanced', '专题图解', []],
];

// 侧栏和手机快捷入口共用同一组目标。只在两门语言之间沿用同一小节。
export function CourseLinks({ reading }) {
  const current = reading?.chapter?.id;
  const inShop = current === 'advanced' && reading.step?.startsWith('shop-');
  return courses.map(([id, label, related, start]) => {
    const selected = id === 'advanced' ? current === id && !!start === !!inShop : id === current || related.includes(current);
    const at = languageNames[id] && languageNames[current] && id !== current ? reading.step : start;
    return <a key={start || id} className={id === 'advanced' && !start ? 'topics-link' : undefined} href={chapterURL(id, reading?.taskId, at)}
      aria-current={selected ? 'location' : undefined}>{label}</a>;
  });
}

export function BookTabs({ route }) {
  const glossary = route.detail === 'glossary';
  return <div className="book-tabs" role="navigation" aria-label="基础学习方式">
    <a href="#/basics" aria-current={route.page === 'basics' ? 'page' : undefined}>图解教材</a>
    <a href="#/concepts" aria-current={route.page === 'concepts' && !glossary ? 'page' : undefined}>概念速览</a>
    <a href="#/concepts/glossary" aria-current={glossary ? 'page' : undefined}>名词解释</a>
  </div>;
}

// 布局只负责导航，不读题库或进度。切换教材、讲义和练习时始终保留同一个侧栏。
export default function StudyShell({ route, reading, tools, children }) {
  const fromBook = route.page === 'guide' && route.from?.startsWith('basics-');
  const active = route.page === 'concepts' || fromBook ? 'basics' : route.page;
  const title = route.page === 'order-retry' ? '下单重试实验'
    : navigation.find(([id]) => id === active)?.[2] ?? '学习材料';
  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="#/basics"><span className="brand-mark" aria-hidden="true">&gt;_</span><span><strong>Go × Java</strong><small>后端学习工作台</small></span></a>
      <nav aria-label="导航">
        {navigation.map(([id, icon, label]) => <Fragment key={id}>
          <a href={'#/' + id} className={active === id ? 'selected' : ''}
            aria-current={active === id ? 'page' : undefined}><span className="nav-icon" aria-hidden="true">{icon}</span>{label}</a>
          {id === 'basics' && <div className="side-courses" role="group" aria-label="入门课程"><CourseLinks reading={reading} /></div>}
        </Fragment>)}
      </nav>
      <a className="career" href={guideURL('docs/backend-job-roadmap.md')}><span>岗位能力地图</span><span aria-hidden="true">↗</span></a>
    </aside>
    <main>
      <header className={'bar' + (reading ? ' reader-bar' : '')}>
        <span><span className="workbench-name">工作台 <span className="crumb" aria-hidden="true">/</span></span><strong>{title}</strong></span>
        {reading ? tools : <span className="local"><i /> {__PAGES__ ? '浏览器进度' : '本机进度'}</span>}
      </header>
      {children}
    </main>
  </div>;
}
