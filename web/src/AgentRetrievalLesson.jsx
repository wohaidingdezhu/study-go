import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';

const titles = {
  'cache-fallback': '缓存故障',
  'database-readiness': '数据库连接',
  'outbox-backlog': '通知队列积压',
};

export function ContextBudgetExercise() {
  const [kept, setKept] = useState([]);
  // 用 v2 真正取回的三份手册做选择。这里用条数演示预算，模型 API 通常按 token 计量。
  const items = __RETRIEVAL_EXAMPLES__.incident.versions[1].evidence;
  const full = kept.length === 2;
  return <section className="panel lesson-panel"><h2>只能带两条资料，你会留下哪两条？</h2>
    <p>店员说「订单已经创建，顾客迟迟没收到通知」。工具查到了下面三条资料。先读内容，再为下一轮回答选两条。可以取消一条重新选。</p>
    <div className="context-options">{items.map(({id, text}) => <label key={id}>
      <input type="checkbox" checked={kept.includes(id)} disabled={full && !kept.includes(id)}
        onChange={event => setKept(event.target.checked ? [...kept, id] : kept.filter(value => value !== id))} />
      <span><strong>{titles[id]}</strong> · {text}</span></label>)}</div>
    <p role="status">{full ? '本轮暂时舍弃：' + items.filter(item => !kept.includes(item.id)).map(item => titles[item.id]).join('、') : '已选 ' + kept.length + ' / 2 条'}</p>
    {full && <p>{kept.includes('outbox-backlog') ? '你保留了通知队列手册。它能告诉你下一步查哪里。要断定这笔订单究竟卡在哪里，还得查订单对应的事件与通知记录。' : '你舍弃了通知队列手册。现在手上的资料能解释缓存和数据库故障，店员关于通知的问题还缺一条直接依据。'} 把取舍和理由记在课末。这次用条数模拟容量，真实模型通常按 token 计算输入长度。</p>}
  </section>;
}

const checks = {
  incident: {
    question: 'v1 的回答少了通知队列。对照两个版本，资料最早在哪一步消失？',
    choices: ['手册库里就没有这份资料', '工具只把前两条资料交给模型', '模型收到了资料，回答时忘了引用'],
    correct: '工具只把前两条资料交给模型',
    answer: 'v2 的工具结果里有队列手册，说明资料存在。v1 的工具结果已经少了这一条，模型在组织回答之前就没拿到它。',
    hint: '先查看两个版本的工具返回里有没有“通知队列积压”，再看最终引用。',
  },
  unmatched: {
    question: '这次把上限调到三条，为什么两次结果仍然一样？',
    choices: ['限制条数的设置没有生效', '没有匹配的手册，提高上限也没有资料可返回', '模型忘了引用第三条'],
    correct: '没有匹配的手册，提高上限也没有资料可返回',
    answer: '上限规定最多取几条。只有检索先找到相关资料，提高上限才可能把更多内容交给模型。',
    hint: '先看 v1 到底取回几条。只有结果多到需要截断时，条数上限才会影响结果。',
  },
};

export default function AgentRetrievalLesson() {
  const [scenario, setScenario] = useState('incident');
  const [version, setVersion] = useState(1);
  const [seenBoth, setSeenBoth] = useState(false);
  const sample = __RETRIEVAL_EXAMPLES__[scenario];
  const run = sample.versions[version - 1];
  function switchScenario(id) {
    setScenario(id);
    setVersion(1);
    setSeenBoth(false);
  }

  return <section className="panel lesson-panel">
    <h2>{scenario === 'incident' ? '助手为什么漏讲了通知队列？' : '提高检索上限，总能找到更多资料吗？'}</h2>
    <p>店里用 Redis 缓存商品、PostgreSQL 保存订单、RabbitMQ 排队发送通知。助手会根据问题查手册，把找到的片段放进下一轮模型能读到的资料里。这些资料就是本次上下文的一部分。取前几条常写成 top-k，k 是最多取几条。</p>
    <p>手册问题：「{sample.question}」</p>
    <div className="concept-options" role="group" aria-label="选择检索上限">{[1, 2].map(v =>
      <button key={v} className="btn" aria-pressed={version === v} onClick={() => {
        setVersion(v);
        if (v === 2) setSeenBoth(true);
      }}>v{v} · 最多取 {v + 1} 条</button>)}</div>
    <div aria-live="polite" className="product-reply">
      <strong>工具返回给模型的资料 · {run.evidence.length} 条</strong>
      {run.evidence.length ? <ul>{run.evidence.map(item => <li key={item.id}><details><summary>{titles[item.id] ?? item.id} · <code>{item.id}</code></summary><p>{item.text}</p></details></li>)}</ul> : <p>手册里没有匹配的条目。</p>}
      <strong>最终回答引用的编号 · {run.citations.length} 条</strong>
      <p>{run.citations.join('、') || '引用列表为空。'}</p>
    </div>
    {!seenBoth && <p>{scenario === 'incident' ? '先猜一猜：如果允许多拿一条手册，哪方面的排查会出现在回答里？再点 v2 核对。' : '先预测：这次把上限调到三条，会多拿到资料吗？再点 v2 核对。'}</p>}
    {seenBoth && <ConceptQuestion key={scenario} title="用刚才的观察判断" lesson={checks[scenario]}>
      {scenario === 'incident' ? <button className="btn primary" onClick={() => switchScenario('unmatched')}>换个问题：如何烤面包？ →</button> :
        <div className="actions"><button className="btn primary" onClick={() => document.getElementById('note')?.focus()}>记下两次对照</button>
          <button className="btn" onClick={() => switchScenario('incident')}>重新对照故障问题</button></div>}
    </ConceptQuestion>}
  </section>;
}
