import { useEffect, useState } from 'react';
import ReviewAnswer from './ReviewAnswer.jsx';

export default function RepairReview({ id, request, returnURL, firstResponse }) {
  const [card, setCard] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [step, setStep] = useState('repair');
  const [response, setResponse] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    request('/api/review/' + encodeURIComponent(id), { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setCard(result); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [id, request, attempt]);

  return <div className="lesson-column">
    <a className="back" href={returnURL}>← 返回复习队列</a>
    <div className="page-head"><div><h1>再练刚才这道题</h1>
      {card?.nextDue && <p>下次复习安排在 {card.nextDue}。现在可以先练一遍。</p>}</div></div>
    {error && <div role="alert" className="notice">{error} <button className="btn" onClick={() => setAttempt(attempt + 1)}>重新读取</button></div>}
    {!card && !error && <p role="status">正在读取复习题…</p>}
    {card && <section className="panel lesson-panel"><h2>{card.question}</h2>
      {step === 'repair' ? <><h3>回到项目里找证据</h3><p>{card.repair}</p>
        <a className="subtle-link" href={`#/tasks/${encodeURIComponent(card.taskId)}`} target="_blank" rel="noopener">打开原练习（新标签页） · {card.task}</a>
        <div className="actions"><button className="btn primary" onClick={() => { setResponse(''); setStep('recall'); }}>收起提示，重新回答</button></div></> :
        <>{step === 'recall' && <><label htmlFor="repair-response">再答一次（选填，刷新后清空）</label>
          <textarea id="repair-response" rows="3" maxLength={2000} value={response} autoFocus placeholder="可以先口述，也可以在这里写下想法。"
            onChange={event => setResponse(event.target.value)} /></>}
          {step === 'compare' && <>
            {firstResponse?.trim() && <div className="answer"><h3>第一次回答</h3><p>{firstResponse}</p></div>}
            {response.trim() && <div className="answer"><h3>这次回答</h3><p>{response}</p></div>}
            <ReviewAnswer solution={card} retry /></>}
          <div className="actions">
            {step === 'recall' ? <button className="btn primary" onClick={() => setStep('compare')}>对照参考要点</button> :
              <a className="btn primary" href={returnURL}>回到复习队列 →</a>}
            <button className="btn" onClick={() => setStep('repair')}>再看练习提示</button>
          </div></>}
    </section>}
  </div>;
}
