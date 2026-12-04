import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';

const titles = {
  'cache-fallback': '缓存故障',
  'database-readiness': '数据库连接',
  'outbox-backlog': '通知队列积压',
};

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
