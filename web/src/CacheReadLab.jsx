import { useState } from 'react';
import { replayReads } from './cache-reads.js';

function ReadRound({ delayed, switchTiming, guideURL }) {
  const [step, setStep] = useState(0);
  const [guess, setGuess] = useState(null);
  const reads = replayReads(delayed);
  const { now, database, before, hit, display, expiresAt } = reads[step];
  const correct = guess === display;
  const hint = hit ? '再看时钟。缓存还在有效期内，后台会直接取里面的数字。'
    : '再看缓存。缓存已清空或已经到期，后台需要去数据库找库存。';
  const explanation = hit
    ? `答对了。缓存命中（HIT），直接显示 ${display} 本。这次读取沿用第 ${expiresAt} 秒的到期时间。`
    : `答对了。缓存未命中（MISS），后台从数据库读到 4 本并回填。这份新副本到第 ${expiresAt} 秒过期。`;
  function openStep(next) {
    setGuess(null);
    setStep(next);
  }
  return <>
    <ol>
      <li>第 0 秒，甲打开商品页，从数据库读到 5 本。{delayed ? '甲的请求暂停，读到的 5 暂时留在程序里。' : '甲马上把 5 写进缓存。'}</li>
      <li>第 4 秒，乙买走一本，数据库存下新库存 4。后台随后删除这个商品的缓存。</li>
      {delayed && <li>第 8 秒，甲继续执行，把手头的 5 写进缓存。它没有再查数据库。</li>}
    </ol>
    <h3>第 {now} 秒，下一位顾客刷新商品页</h3>
    <dl className="journey-records">
      <div><dt>数据库库存</dt><dd>{database} 本</dd></div>
      <div><dt>上次写入的缓存</dt><dd>{before ? before.stock + ' 本' : '已清空'}</dd></div>
      <div><dt>这份缓存何时到期</dt><dd>{before ? '第 ' + before.expiresAt + ' 秒' : '—'}</dd></div>
    </dl>
    <p>缓存的有效期是 20 秒，从写入时开始算。你预计这次会显示几本？</p>
    <div className="actions">{[4, 5].map(value => <button className="btn" key={value} aria-pressed={guess === value}
      onClick={() => setGuess(value)}>{value} 本</button>)}</div>
    <p role="status" className="feedback">{guess !== null && (correct ? explanation : hint)}</p>
    {correct && (step + 1 < reads.length
      ? <button className="btn primary" onClick={() => openStep(step + 1)}>继续到第 {reads[step + 1].now} 秒 →</button>
      : <div><p>隔天复述：顾客看见还有 5 本，想一次买 5 本。数据库实际只剩 4 本，下单时应该由谁判断库存够不够？</p>
        <div className="actions"><button className="btn" onClick={switchTiming}>换成{delayed ? '立即' : '稍后'}写缓存，再预测一次</button></div>
        <a className="subtle-link" href={guideURL('docs/11-cache-reliability.md')}>运行 Go 和 Java 版本，核对这三次读取 →</a></div>)}
    {step > 0 && <div className="actions"><button className="btn" onClick={() => openStep(step - 1)}>回看上一次读取</button></div>}
  </>;
}

export default function CacheReadLab({ guideURL }) {
  const [delayed, setDelayed] = useState(false);
  return <section className="panel lesson-panel"><h2>买走一本，为什么刷新还会看到 5 本？</h2>
    <p>数据库记着商店实际可卖的数量。为了让商品页打开得快，后台把查到的数量临时抄一份放进 Redis，这份副本叫缓存。下面在浏览器模拟同一笔购买，只改变甲把副本写回去的时间。</p>
    <div className="actions" role="group" aria-label="甲什么时候写入缓存">
      <button className="btn" aria-pressed={!delayed} onClick={() => setDelayed(false)}>甲立即写缓存</button>
      <button className="btn" aria-pressed={delayed} onClick={() => setDelayed(true)}>甲稍后写缓存</button>
    </div>
    {/* 改变先后顺序时从第一题重新开始，防止带入上一轮的预测。 */}
    <ReadRound key={String(delayed)} delayed={delayed} switchTiming={() => setDelayed(!delayed)} guideURL={guideURL} />
  </section>;
}
