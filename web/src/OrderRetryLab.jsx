import { useState } from 'react';
import { newShop, outcomes, submitOrder } from './order-retry.js';

const rounds = [
  { key: 'A', quantity: 5, title: '网页没收到答复，又原样发了一次', options: ['shortage', 'replay'],
    hint: '先看看标记 A 有没有对应的订单。顾客第一次买的 5 本已经记在哪里了？' },
  { key: 'A', quantity: 1, title: '保留标记 A，把数量改为 1 本', options: ['replay', 'conflict'],
    hint: '如果把原订单发回去，顾客刚要求买 1 本，订单里却写着几本？' },
  { key: 'B', quantity: 1, title: '还是买 1 本，这次换成新标记 B', options: ['conflict', 'shortage'],
    hint: '订单 1 上写的是 A。找不到标记 B 时，要按一笔新购买检查什么？' },
];

const replies = { shortage: '告诉顾客库存不足', replay: '返回原来的 1 号订单', conflict: '提示同一个标记对应了不同的数量' };

function GuidedRetry({ onExplore }) {
  // 三次判断都从同一笔已经成功的购买出发，每次只改变一个条件。
  const [purchased] = useState(() => submitOrder(newShop(), 'A', 5).shop);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const round = rounds[index];
  const result = submitOrder(purchased, round.key, round.quantity);
  const correct = answer === result.outcome;
  const last = index === rounds.length - 1;

  function openRound(next) {
    setAnswer('');
    setIndex(next);
  }

  return <section className="panel lesson-panel lesson-column" aria-label="跟着订单练重试">
    <p className="muted">第 {index + 1} 题，共 {rounds.length} 题</p><h2>{round.title}</h2>
    <p>店里原有 5 本。第一次购买时，网页用标记 A 买走 5 本。后台已经保存了 1 号订单，但回复在路上丢了，顾客还没拿到订单号。</p>
    <dl className="journey-records" aria-label="再次请求前的店内记录">
      <div><dt>剩余库存</dt><dd>{purchased.stock} 本</dd></div>
      <div><dt>已有订单</dt><dd>{purchased.orders.length} 笔</dd></div>
      <div><dt>原订单数量</dt><dd>{purchased.orders[0].quantity} 本</dd></div>
    </dl>
    <h3>收到「标记 {round.key}，买 {round.quantity} 本」，后台该怎样回复？</h3>
    <div className="actions">{round.options.map((value) => <button key={value} className="btn" aria-pressed={answer === value}
      onClick={() => setAnswer(value)}>{replies[value]}</button>)}</div>
    <p className="feedback" role="status">{answer && (correct ? '答对了。' + result.reason : round.hint + ' 再选一次。')}</p>
    {correct && <div className="product-reply"><span>后台处理后的结果</span>
      <strong>{outcomes[result.outcome]}</strong>
      <p>库存 {result.shop.stock} 本，订单共 {result.shop.orders.length} 笔。{result.shop.orders[0].id} 号订单上的数量仍是 {result.shop.orders[0].quantity} 本。</p>
    </div>}
    {correct && last && <p>标记 A 是网页给一次购买起的编号，叫作幂等键。后台先查这个标记，用它决定是找回旧订单，还是处理一笔新购买。</p>}
    <div className="actions">{correct && (last
      ? <button className="btn primary" onClick={onExplore}>自己换数量，试一笔新订单 →</button>
      : <button className="btn primary" onClick={() => openRound(index + 1)}>下一题 →</button>)}
      {index > 0 && <button className="btn" onClick={() => openRound(index - 1)}>回看上一题</button>}
    </div>
  </section>;
}

export default function OrderRetryLab() {
  const [guided, setGuided] = useState(true);
  const [shop, setShop] = useState(newShop);
  const [key, setKey] = useState('A');
  const [quantity, setQuantity] = useState(5);
  const [prediction, setPrediction] = useState('');
  const [feedback, setFeedback] = useState('');

  function send(event) {
    event.preventDefault();
    const result = submitOrder(shop, key, quantity);
    const verdict = prediction === result.outcome ? '预测正确' : '你的预测是「' + outcomes[prediction] + '」';
    setFeedback(verdict + '。键 ' + key + ' 购买 ' + quantity + ' 件的结果为「' + outcomes[result.outcome] + '」。' +
      result.reason + ' 库存 ' + shop.stock + ' → ' + result.shop.stock + '。');
    setShop(result.shop);
    setPrediction('');
  }

  function restart() {
    setShop(newShop());
    setKey('A');
    setQuantity(5);
    setPrediction('');
    setFeedback('已重新开始，库存恢复为 5 件。');
  }

  return <>
    <a className="back" href="#/tasks/idempotency">← 请求幂等练习</a>
    <div className="page-head"><div><h1>下单重试实验</h1><p>一次购买发了两遍，店家该记几笔订单？在网页里模拟一次。</p>
      <div className="actions" role="group" aria-label="练习方式">
        <button className={guided ? 'btn primary' : 'btn'} aria-pressed={guided} onClick={() => setGuided(true)}>跟着三道题学</button>
        <button className={guided ? 'btn' : 'btn primary'} aria-pressed={!guided} onClick={() => setGuided(false)}>自己下单试试</button>
      </div></div></div>
    <div hidden={!guided}><GuidedRetry onExplore={() => setGuided(false)} /></div>
    <div hidden={guided}>
    <div className="detail-grid">
      <form className="panel" onSubmit={send}>
        <h2>预测下一次响应</h2>
        <p>幂等键是客户端给一笔下单意图取的编号。如果上次响应丢了，可以带上原键和原参数重试。</p>
        <div className="agent-controls">
          <div><label htmlFor="retry-key">幂等键</label><select id="retry-key" value={key} onChange={e => setKey(e.target.value)}><option>A</option><option>B</option></select></div>
          <div><label htmlFor="retry-quantity">购买数量</label><select id="retry-quantity" value={quantity} onChange={e => setQuantity(Number(e.target.value))}>{[1, 2, 5].map(n => <option key={n} value={n}>{n} 件</option>)}</select></div>
          <div><label htmlFor="retry-prediction">你预计会发生什么？</label><select id="retry-prediction" value={prediction} onChange={e => setPrediction(e.target.value)} required>
            <option value="" disabled>选择结果</option>{Object.entries(outcomes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select></div>
        </div>
        <div className="actions"><button className="btn primary" disabled={!prediction}>提交并核对</button><button className="btn" type="button" onClick={restart}>重置实验</button></div>
        <p className="feedback" role="status">{feedback}</p>
      </form>
      <section className="panel"><h2>库存与订单</h2><p>Notebook 剩余 <strong>{shop.stock}</strong> 件，已创建 <strong>{shop.orders.length}</strong> 笔订单。</p>
        {shop.orders.length > 0 && <ul>{shop.orders.map(order => <li key={order.id}>订单 #{order.id} · 键 {order.key} · {order.quantity} 件</li>)}</ul>}
        <h2>面试追问</h2><p>买光后，把数量改成 1。继续用 A 和换成 B 都会看到 409，你能从错误原因解释两者的区别吗？</p>
        <a className="subtle-link" href="#/guide/docs%2F02-http.md">用 Go 和 Java 接口验证 →</a>
      </section>
    </div></div>
  </>;
}
