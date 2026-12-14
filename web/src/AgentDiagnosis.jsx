import { useEffect, useRef, useState } from 'react';
import samples from './adapter-samples.json';

const diagnoses = {
  ok: {
    label: '查到资料，助手引用后回答',
    why: '第二轮收到 1 条证据。回答引用了 cache-fallback。还要读原文，确认回答保留了主数据库可用这个条件。',
    review: 'agent-http-request', day: 11,
  },
  empty: {
    label: '查完了，手册里没有匹配资料',
    why: '第二轮有一条查找记录，里面的证据数为 0。助手可以如实说明手册没有匹配项。',
    review: 'agent-http-results', day: 12,
  },
  missing: {
    label: '没有传回查询记录，助手反复请求',
    why: '工具已完成两次，后面的模型请求仍没有查询记录。第三次请求之后就用完了步骤预算。先检查 buildInput 有没有传回 state.Observations。',
    review: 'agent-http-results', day: 12,
  },
  busy: {
    label: '模型接口暂时不可用',
    why: '第一轮 HTTP 返回 503，适配器没有拿到模型决策。先查接口是否恢复，不能据此推断手册里有没有资料。',
    review: 'agent-http-failures', day: 13,
  },
  conflict: {
    label: '回复同时要求调用工具和结束任务',
    why: 'HTTP 200 表示请求成功。回复却同时给了 call 和 answer，违反二选一的约定。执行器在运行工具前就拒绝了这份决策。',
    review: 'agent-http-failures', day: 13,
  },
};

function newRound(ids) {
  // 只打乱题目的顺序，保留每份 Go 录制结果内部的事件顺序。
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { order, answers: [], showResult: false };
}

// 只在当前标签页暂存答题进度。课程完成状态仍由学员自己保存的练习记录决定。
const roundKey = 'study-go:diagnosis:v1';

function restoreRound() {
  const ids = Object.keys(diagnoses);
  try {
    const { order, answers, showResult } = JSON.parse(sessionStorage.getItem(roundKey)) ?? {};
    if (Array.isArray(order) && order.length && order.every(id => ids.includes(id)) &&
      new Set(order).size === order.length && Array.isArray(answers) && answers.length <= order.length &&
      typeof showResult === 'boolean' && (!showResult || answers.length > 0) &&
      answers.every((answer, i) => answer?.id === order[i] && ids.includes(answer.choice) &&
        [0, 1, 2, 3].includes(answer.count))) {
      return { order, answers, showResult };
    }
  } catch {
    // 浏览器禁用存储或旧数据无法解析时，仍可以完成一轮。
  }
  return newRound(ids);
}

function completedCount(id) {
  // 模型提出的请求可能在工具执行前就已被拒绝，按实际完成事件计数。
  return samples[id].run.events.filter(event => event.kind === 'tool_completed').length;
}

function isCorrect(answer) {
  return answer.choice === answer.id && answer.count === completedCount(answer.id);
}

function Clues({ sample }) {
  return <div className="product-reply">
    <strong>店员问「{sample.exchanges[0].request.question}」</strong>
    <ol>{sample.exchanges.map(({ request, status, reply }, index) => <li key={index}>
      HTTP {status} · {request.results?.length ? '带回 ' + request.results.length + ' 次查找记录，包含 ' +
        request.results.flatMap(result => result.evidence).length + ' 条证据' : '没有带回查找记录'}
      <br />回复字段 <code>{Object.keys(reply ?? {}).join(' + ') || '无模型决策'}</code>
    </li>)}</ol>
    <strong>执行器事件</strong>
    <code>{sample.run.events.map(event => event.kind).join(' → ')}</code>
    {sample.run.answer && <p>最终回答引用 {sample.run.answer.citations.join('、') || '0 条'}</p>}
    <details className="course-stage"><summary>这些英文怎么看？</summary>
      <p>call 是请求调用工具，answer 是最终回答。tool_requested 表示有人提出请求，tool_completed 表示工具运行完毕。run_completed 表示任务结束，run_failed 表示任务失败。</p>
    </details>
  </div>;
}

function DiagnosisCase({ onSubmit }) {
  const [count, setCount] = useState(null);
  const [choice, setChoice] = useState('');
  return <>
    <h3>工具实际完成了几次？</h3>
    <div className="actions">{[0, 1, 2, 3].map(n =>
      <button className="btn" key={n} aria-pressed={count === n} onClick={() => setCount(n)}>{n} 次</button>)}</div>
    <h3>这份记录说明了什么？</h3>
    <div className="concept-options">{Object.entries(diagnoses).map(([key, { label }]) =>
      <button className="btn" key={key} aria-pressed={choice === key} onClick={() => setChoice(key)}>{label}</button>)}</div>
    <button className="btn primary" disabled={count === null || !choice} onClick={() => onSubmit({ count, choice })}>核对判断</button>
  </>;
}

export default function AgentDiagnosis({ onWriteNote, guide }) {
  const heading = useRef(null);
  const [round, setRound] = useState(restoreRound);
  useEffect(() => {
    try {
      sessionStorage.setItem(roundKey, JSON.stringify(round));
    } catch {
      // 当前页面仍保留 React 状态。
    }
  }, [round]);
  const { answers, order, showResult } = round;
  const index = answers.length - (showResult ? 1 : 0);
  const id = order[index];
  const missed = answers.filter(answer => !isCorrect(answer));
  const last = answers[index];

  function submit({ count, choice }) {
    setRound({ order, answers: [...answers, { id, count, choice }], showResult: true });
  }

  function nextCase() {
    setRound({ ...round, showResult: false });
    if (answers.length < order.length) heading.current?.focus();
  }

  if (index === order.length) return <section className="panel lesson-panel diagnosis">
    <h2>本轮答对 {answers.length - missed.length} / {answers.length} 份记录</h2>
    <p>工具完成次数和原因都判断正确，才算答对这一份。挑一份记录，用自己的话说明你最先检查了哪个字段。</p>
    {missed.map(({ id }) => <p key={id}>{diagnoses[id].label} · <a href={'#/tasks/' + diagnoses[id].review} target="_blank" rel="noopener">回到 Day {diagnoses[id].day} 补练（新标签页） →</a></p>)}
    <div className="actions">
      {missed.length > 0 && <button className="btn primary" onClick={() => setRound(newRound(missed.map(answer => answer.id)))}>只重练错题</button>}
      <button className="btn" onClick={() => setRound(newRound(Object.keys(diagnoses)))}>打乱重练全部</button>
      <button className="btn" onClick={onWriteNote}>写下我的排查过程</button>
    </div>
    <a className="subtle-link" href={guide}>查看排查方法和面试追问 →</a>
  </section>;

  return <section className="panel lesson-panel diagnosis">
    <h2 ref={heading} tabIndex={-1}>商店助手排查练习 · {index + 1} / {order.length}</h2>
    <p>根据本机模拟接口的运行记录判断。每份记录独立，先看模型收到的资料，再看执行器留下的事件。</p>
    <Clues sample={samples[id]} />
    {!showResult ? <DiagnosisCase onSubmit={submit} /> : <>
      <div role="status">
        <h3>{isCorrect(last) ? '两项都答对了' : '再对照一次记录'}</h3>
        <p>你选了 {last.count} 次，{diagnoses[last.choice].label}。</p>
        <p>实际出现了 {completedCount(id)} 次 tool_completed。{diagnoses[id].why}</p>
      </div>
      <button className="btn primary" onClick={nextCase}>{answers.length === order.length ? '查看本轮结果' : '下一份记录'}</button>
    </>}
  </section>;
}
