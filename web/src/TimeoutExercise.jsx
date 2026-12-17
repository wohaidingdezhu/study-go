import { useState } from 'react';

// 课堂时间线使用固定时刻，和下面的 Go 真实运行记录分开展示。
// 三个等待上限分别落在响应头之前、正文传输中、读完之后，避开同时到达的边界。
const choices = [
  ['late', '还没收到状态码', '100 毫秒时就停止了。状态码要到第 200 毫秒才到。'],
  ['stalled', '收到了 200，正文还没读完', '200 毫秒时已经收到状态码。等到第 400 毫秒，正文还差 200 毫秒才能读完。'],
  ['ok', '读完正文，可以开始解析', '正文在第 600 毫秒传完，早于 800 毫秒的上限。下一步还要检查格式和指令。'],
];

export default function TimeoutExercise() {
  const [limit, setLimit] = useState(400);
  const [guess, setGuess] = useState('');
  const [solved, setSolved] = useState([]);
  const expected = choices[limit < 200 ? 0 : limit < 600 ? 1 : 2];
  const correct = guess === expected[0];

  function predict(key) {
    setGuess(key);
    if (key === expected[0] && !solved.includes(limit)) setSolved([...solved, limit]);
  }

  return <section className="concept-question timeout-lab">
    <h3>调一调这次请求能等多久</h3>
    <p>假设第 200 毫秒收到 HTTP 200，第 600 毫秒才读完整份回复。下面的数字是课堂假设，点击后立即验证。</p>
    <div className="actions" role="group" aria-label="最长等待时间">
      {[100, 400, 800].map(ms => <button key={ms} className="btn" aria-pressed={limit === ms}
        onClick={() => { setLimit(ms); setGuess(''); }}>{ms} 毫秒{solved.includes(ms) && ' ✓'}</button>)}
    </div>
    <div className="timeout-axis" aria-hidden="true">
      <span>发出</span><span>收到 200</span><span>读完正文</span>
      <div style={{ width: limit / 8 + '%' }} />
    </div>
    <p>从发出开始最多等 <strong>{limit} 毫秒</strong>，程序能读到哪一步？</p>
    <div className="concept-options">{choices.map(([key, label]) =>
      <button className="btn" key={key} aria-pressed={guess === key} onClick={() => predict(key)}>{label}</button>)}</div>
    <div role="status" className="feedback">{guess && <>
      <strong>{correct ? '判断正确' : '再试一次'} · 已答对 {solved.length} / 3</strong>
      <p>{correct ? expected[2] : '把等待上限分别和 200、600 比较。收到状态码以后，计时仍在继续。'}</p>
      {correct && (solved.length === 3 ? '三种都判断对了。往下对比 Go 记录中的超时和 503。' : '再换一个等待上限试试。')}
    </>}</div>
  </section>;
}
