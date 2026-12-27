import { useState } from 'react';
import samples from '../../../contracts/ai-shop.json';

// 和 Go 的 TestShop 共用演示答案。手动推进能在普通浏览器里看清通常一闪而过的中间状态。
export default function ShopReplay({ lesson }) {
  const [choice, setChoice] = useState(lesson === 'shop-rag' ? 2 : 0);
  const [index, setIndex] = useState(0);
  const item = samples[choice];
  const opening = '查询结果：';
  const events = [
    ['tool', '请求工具', item.tool],
    item.source ? ['source', '找到依据', item.source] : ['empty', '没有依据', item.empty],
    ...(item.source ? [['delta', '新增文字', opening]] : []),
    ['delta', '新增文字', item.answer.slice(item.source ? opening.length : 0)],
    ['done', '回答结束', '这一次响应已经完整收到。'],
  ];
  const shown = events.slice(0, index + 1);
  const answer = shown.filter(([type]) => type === 'delta').map(([, , text]) => text).join('');
  const [kind, label, text] = events[index];
  const last = index === events.length - 1;
  return <section className="shop-replay" aria-label="文具店助手事件回放">
    <h2>慢放一次回答</h2>
    <p>这里回放 Go 演示模式的四个样例。换一个问题，看哪一步出现了可以核对的依据。</p>
    <select aria-label="换个问题" value={choice} onChange={event => {
      setChoice(Number(event.target.value));
      setIndex(0);
    }}>
      {samples.map(({ question }, i) => <option key={question} value={i}>{question}</option>)}
    </select>
    <div aria-live="polite" aria-atomic="true">
      <div className="shop-event">
        <strong>{index + 1} / {events.length} · {label} <code>{kind}</code></strong>
        <div>{text}</div>
      </div>
      <strong>顾客看到的回答</strong>
      <div>{answer || '还在等正文…'}</div>
      {index > 1 && <small>核对原文 · {item.source || item.empty}</small>}
    </div>
    <div className="actions">
      <button className="btn" disabled={!index} onClick={() => setIndex(index - 1)}>上一步</button>
      <button className="btn primary" onClick={() => setIndex(last ? 0 : index + 1)}>{last ? '重新回放' : '接收下一条 →'}</button>
    </div>
  </section>;
}
