import { useState } from 'react';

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

// 两个版本使用同一个问题。用回放中的编号配对，直接显示在哪一步少掉了一份资料。
function RetrievalMap({ sample, run }) {
  const documents = sample.versions[1].evidence;
  const selected = new Set(run.evidence.map(item => item.id));
  return <figure className="book-diagram">
    <figcaption>手册从哪里进入回答</figcaption>
    <div className="retrieval-map" aria-live="polite">
      <div><strong>匹配的手册</strong><strong>交给模型</strong><strong>回答引用</strong></div>
      {documents.map(({ id }) => <div key={id}>
        <span>{titles[id] ?? id}</span>
        <span className={selected.has(id) ? 'included' : ''}>{selected.has(id) ? '已送入' : '超出上限'}</span>
        <span>{run.citations.includes(id) ? '已引用' : '未引用'}</span>
      </div>)}
      {!documents.length && <div><span>0 条</span><span>空列表</span><span>0 条</span></div>}
    </div>
    <div className="scene-note">{!documents.length
      ? '两次都没找到烘焙资料。把上限从 2 改到 3，也不会凭空多出一条手册。'
      : selected.has('outbox-backlog')
        ? '上限改成 3 后，队列手册也能交给模型。这一版回答里出现了它的编号。'
        : '明明有队列手册，但只取前两条，模型没看到第三条。资料在生成答复之前就被截掉了。'}</div>
  </figure>;
}

export default function AgentRetrievalLesson() {
  const [scenario, setScenario] = useState('incident');
  const [version, setVersion] = useState(1);
  const sample = __RETRIEVAL_EXAMPLES__[scenario];
  const run = sample.versions[version - 1];
  function switchScenario(id) {
    setScenario(id);
    setVersion(1);
  }

  return <section className="panel lesson-panel">
    <h2>{scenario === 'incident' ? '助手为什么漏讲了通知队列？' : '提高检索上限，总能找到更多资料吗？'}</h2>
    <p>店里用 Redis 缓存商品、PostgreSQL 保存订单、RabbitMQ 排队发送通知。助手会根据问题查手册，把找到的片段放进下一轮模型能读到的资料里。这些资料就是本次上下文的一部分。取前几条常写成 top-k，k 是最多取几条。</p>
    <p>手册问题：「{sample.question}」</p>
    <div className="actions" role="group" aria-label="选择检索上限">{[1, 2].map(v =>
      <button key={v} className="btn" aria-pressed={version === v} onClick={() => setVersion(v)}>v{v} · 最多取 {v + 1} 条</button>)}</div>
    <RetrievalMap sample={sample} run={run} />
    <details className="product-reply"><summary>展开原文和引用编号</summary>
      <strong>工具返回给模型的资料 · {run.evidence.length} 条</strong>
      {run.evidence.length ? <ul>{run.evidence.map(item => <li key={item.id}><details><summary>{titles[item.id] ?? item.id} · <code>{item.id}</code></summary><p>{item.text}</p></details></li>)}</ul> : <p>手册里没有匹配的条目。</p>}
      <strong>最终回答引用的编号 · {run.citations.length} 条</strong>
      <p>{run.citations.join('、') || '引用列表为空。'}</p>
    </details>
    <div className="actions"><button className="btn" onClick={() => switchScenario(scenario === 'incident' ? 'unmatched' : 'incident')}>
      {scenario === 'incident' ? '换个问题 · 如何烤面包？' : '回看故障问题'}
    </button></div>
  </section>;
}
