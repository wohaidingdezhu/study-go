import { useRef, useState } from 'react';
import samples from './call-samples.json';

// 第一组先体验乱序，后三组用相同的请求辨认不同故障。
const rounds = ['reverse', 'missing', 'unknown', 'duplicate'];
const options = [
  ['arrival', '直接按到达顺序交给 A、B', '先核对第一份结果的编号。先返回的工具可能后发出。'],
  ['reverse', '交换顺序，把第二份交给 A，第一份交给 B', '先检查有没有两份结果，第二份写着 A、第一份写着 B 吗？'],
  ['duplicate', '停止，有一个编号返回了两次', '看看同一个编号是否在返回列表里出现了两次。'],
  ['unknown', '停止，收到了没有请求过的编号', '对照最初发出的 A 和 B，哪个返回编号不在其中？'],
  ['missing', '停止，已有编号都正常，但仍缺一份结果', '先检查已到达的编号是否重复或陌生。带有编号的零条结果也算一次返回。'],
];

const reasons = {
  reverse: 'B 先到，烤面包查到了零条资料。A 后到，缓存问题查到了手册。按到达顺序分配会把手册交给烤面包的问题。',
  missing: '只有 A 返回。还不知道 B 查到了什么，不能补一份空列表冒充查询完成。',
  unknown: '本轮只请求了 A 和 B。C 不能替代 B，即使收到了两份结果也要停下来。',
  duplicate: 'B 返回两次，数量看起来够了，A 却没有回来。先报重复，不能让第二份 B 覆盖第一份。',
};

function describe(result) {
  return result.call_id + ' · ' + (result.evidence.length ? '手册 ' + result.evidence.join('、') : '0 条资料');
}

export default function AgentCallLesson({ guideLinks, onWriteNote }) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(null);
  const heading = useRef(null);
  const id = rounds[index];
  const sample = samples.cases[id];
  const correct = choice === id;
  const last = index === rounds.length - 1;

  function goTo(next) {
    setIndex(next);
    setChoice(null);
    heading.current?.focus();
  }

  return <section className="panel lesson-panel diagnosis call-lab">
    <h2 ref={heading} tabIndex={-1}>把结果交回原来的问题 · {index + 1} / {rounds.length}</h2>
    <p>商店助手用同一个工具查两次手册。每次查询有自己的调用编号（call_id），就像取餐号。两份结果都核对完，才一起交给模型。</p>
    <div className="product-reply">
      <strong>先发出两次查询</strong>
      {samples.calls.map(call => <p key={call.call_id}>{call.call_id} · {call.query}</p>)}
      <strong>按到达先后查看结果</strong>
      <ol>{sample.arrivals.map((reply, i) => <li key={i}>{describe(reply)}</li>)}</ol>
    </div>
    <h3>截止时间到了，这批结果怎么处理？</h3>
    <p>先逐条检查陌生编号和重复编号，再查有没有缺失。通过后按发出顺序回填。</p>
    {!correct && <div className="concept-options">{options.map(([key, label]) =>
      <button className="btn" key={key} aria-pressed={choice === key} onClick={() => setChoice(key)}>{label}</button>)}</div>}
    <div role="status" className="feedback">{correct ? <>
      <strong>判断正确 · {sample.error || '可以回填'}</strong>
      <p>{reasons[id]}</p>
      {sample.ordered && <ol>{sample.ordered.map(reply => <li key={reply.call_id}>{describe(reply)}</li>)}</ol>}
    </> : choice && <p>再试一次。{options.find(([key]) => key === choice)[2]}</p>}</div>
    {correct && (last ? <div className="actions">
      <button className="btn primary" onClick={onWriteNote}>记下我的判断方法</button>
      <button className="btn" onClick={() => goTo(0)}>再练一轮</button>
    </div> : <button className="btn primary" onClick={() => goTo(index + 1)}>下一批结果 →</button>)}
    <details className="course-stage lesson-foot"><summary>用 Go 复现这四批结果</summary>
      <p>网页展示本机 Go 程序生成的样例。它执行两次手册查询，再模拟乱序和故障。没有连接外部模型。在项目根目录运行下面的命令。</p>
      <pre><code>(cd labs/stack &amp;&amp; go run ./cmd/agent-call-lab)</code></pre>
      {guideLinks}
    </details>
  </section>;
}
