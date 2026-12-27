import { useState } from 'react';
import { requestText, responseText } from '../order-messages.js';
import flow from '../../../contracts/order-flow.json';

// 页面只移动观察位置。切换到第 6 步不会再次提交前面的请求。
const notes = {
  invalid: ['数量填了 0', 'JSON 能被解析，但数量不在 1 到 100 之间。失败没有占用 lesson-1。'],
  created: ['改成买 2 本', '下单成功。只在这里扣掉 2 本并创建订单。Location 是之后查订单的地址。'],
  lookup: ['打开订单详情', '读到购买数量 2。GET 只查记录，不再扣库存。'],
  replay: ['原样重试', '键和参数与第 2 步相同。拿回的仍是订单 1，响应是 200，没有新建。'],
  conflict: ['同一个键改成买 1 本', 'lesson-1 已用于买 2 本，不能再代表另一组参数。先查原订单，确认用户是否真要另买。'],
  shortage: ['另买 4 本', '新键 lesson-2 表示另一笔购买。这次只剩 3 本，应提示余量，等顾客确认是否减少数量。'],
  missing: ['查看订单 2', '只有第 2 步创建了订单 1。后来几次操作都没有增加订单，查询订单 2 返回 404。'],
};

export default function OrderFlow() {
  const [index, setIndex] = useState(0);
  const item = flow[index];
  const [, note] = notes[item.id];
  const before = index === 0 ? 5 : flow[index - 1].stock;
  const last = index === flow.length - 1;
  return <section className="order-flow" aria-label="七次请求回放">
    <h2>跟着订单看库存</h2>
    <p>固定回放 · 每一步接着上一步。用「下一步」沿时间往后看，也可以直接选一步。</p>
    <select aria-label="选择请求" value={index} onChange={event => setIndex(Number(event.target.value))}>
      {flow.map(({ id }, i) => <option key={id} value={i}>{i + 1} / {flow.length} · {notes[id][0]}</option>)}
    </select>
    <div aria-live="polite" aria-atomic="true">
      <div className="order-call">
        <div><small>网页发出</small><code>{item.method} {item.path}</code>
          {item.body && <span>商品 {item.body.productId} · 数量 {item.body.quantity} · 键 {item.key}</span>}</div>
        <div><small>服务返回</small><code>{item.status} · {item.response.error || '订单 ' + item.response.id}</code>
          {item.location && <span>Location: {item.location}</span>}</div>
      </div>
      <div className="order-facts"><strong>库存 {before} → {item.stock} 本</strong><strong>订单共 {item.orders} 笔</strong></div>
      <p>{note}</p>
    </div>
    <details><summary>看请求和响应中的关键字段</summary>
      <pre><code>{requestText(item)}</code></pre>
      <pre><code>HTTP {item.status}{'\n' + responseText(item)}</code></pre>
    </details>
    <div className="actions">
      <button className="btn" disabled={!index} onClick={() => setIndex(index - 1)}>上一步</button>
      <button className="btn primary" onClick={() => setIndex(last ? 0 : index + 1)}>{last ? '从头回放' : '下一步 →'}</button>
    </div>
  </section>;
}
