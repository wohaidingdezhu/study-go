import { useEffect, useRef } from 'react';
import { bookOrigin } from '../backend-book.js';
import { replayTraces } from '../http-order-traces.js';
import { guideURL } from '../navigation.jsx';
import { requestText, responseText } from '../order-messages.js';
import flow from '../../../contracts/order-flow.json';

// 页面只移动观察位置。切换到第 6 步不会再次提交前面的请求。
const notes = {
  invalid: ['数量填了 0', 'JSON 能被解析，但数量不在 1 到 100 之间。失败没有占用 lesson-1。'],
  created: ['改成买 2 本', '下单成功。只在这里扣掉 2 本并创建订单。Location 是之后查订单的地址。'],
  lookup: ['打开订单详情', '读到购买数量 2。GET 只查记录，不再扣库存。'],
  replay: ['同一笔购买再发一次', '购买标记和参数与第 2 步相同。拿回的仍是订单 1，响应是 200，没有新建。'],
  conflict: ['沿用购买标记，改买 1 本', 'lesson-1 已用于买 2 本，不能再代表另一组参数。先查原订单，确认用户是否真要另买。'],
  shortage: ['另买 4 本', '新标记 lesson-2 表示另一笔购买。这次只剩 3 本，应提示余量，等顾客确认是否减少数量。'],
  missing: ['查看订单 2', '只有第 2 步创建了订单 1。后来几次操作都没有增加订单，查询订单 2 返回 404。'],
};

export default function OrderFlow({ caseId, onCaseChange, taskId }) {
  // 地址、阅读书签和下拉框共享同一个步骤，避免从源码返回时丢失位置。
  const index = Math.max(0, flow.findIndex(step => step.id === caseId));
  const setIndex = i => onCaseChange(flow[i].id);
  const item = flow[index];
  const trace = replayTraces[item.id];
  const origin = bookOrigin('advanced', 'order-flow', item.id);
  const section = useRef(null);
  const initialCase = useRef(caseId);
  // 只在带步骤的链接首次打开时定位，点「下一步」时不把按钮滚出视口。
  useEffect(() => {
    if (initialCase.current) section.current?.scrollIntoView();
  }, []);
  const [, note] = notes[item.id];
  const before = index === 0 ? 5 : flow[index - 1].stock;
  const last = index === flow.length - 1;
  return <section ref={section} className="order-flow" aria-label="七次请求回放">
    <h2>跟着订单看库存</h2>
    <p>从 5 本库存开始，点「下一步」看变化。这里回放固定样例，不会真实下单。</p>
    <select aria-label="选择请求" value={index} onChange={event => setIndex(Number(event.target.value))}>
      {flow.map(({ id }, i) => <option key={id} value={i}>{i + 1} / {flow.length} · {notes[id][0]}</option>)}
    </select>
    <div aria-live="polite" aria-atomic="true">
      <div className="order-call">
        <div><small>网页发出 · {item.requestId}</small><code>{item.method} {item.path}</code>
          {item.body && <span>商品 {item.body.productId} · 数量 {item.body.quantity} · 购买标记 {item.key}</span>}</div>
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
    <details><summary>三个编号分别有什么用？</summary>
      <p><b>X-Request-ID</b> 标记一次通信。第 2 步发出 req-02，第 4 步重试发出 req-04。服务把各自的编号放回响应头，方便按编号查日志。</p>
      <p><b>Idempotency-Key</b> 是幂等键，表示同一次购买。重试时沿用 lesson-1 和原参数，让服务认出之前已处理过。第 1 步校验失败，没有保存这个键。</p>
      <p><b>订单号</b> 在创建成功后由服务分配。第 2、3、4 步返回的 id 都是 1，所以这里只有一笔订单。查单时用 /orders/1 就能找到它。</p>
    </details>
    <div className="actions">
      <button className="btn" disabled={!index} onClick={() => setIndex(index - 1)}>上一步</button>
      <button className="btn primary" onClick={() => setIndex(last ? 0 : index + 1)}>{last ? '从头回放' : '下一步 →'}</button>
    </div>
    <div className="order-source-links">
      <strong>第 {index + 1} 步 · 代码怎么判断？</strong>
      <p>{trace.explanation}</p>
      <div>{['Go', 'Java'].map(language =>
        <a key={language} className="btn" href={guideURL(trace[language.toLowerCase()][0], 'trace-' + item.id, origin, taskId)}>
          看 {language} 源码 ↗
        </a>)}</div>
    </div>
  </section>;
}
