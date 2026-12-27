import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';
import { orderTraces } from './http-order-traces.js';
import { requestText, responseText } from './order-messages.js';
import { chapterURL } from './backend-book.js';
import flow from '../../contracts/order-flow.json';

// 三步入门与七步回放沿用同一组请求，避免示例和实际响应分开维护。
const labels = { 400: 'Bad Request', 201: 'Created', 200: 'OK' };
const guide = {
  invalid: ['店里有 5 本。顾客选了 1 号商品，却填了 0 本。看看后台会在哪一步停止。', '后台读懂了 JSON，但数量必须在 1 到 100 之间。', '把数量改成 2 本'],
  created: ['保留购买标记和商品编号，把数量改成 2。新请求的编号是 req-02。', '创建成功。Location 响应头给出了以后查询这笔订单的路径。', '用 Location 准备查询订单'],
  lookup: ['用 GET 读取刚才的订单，留意查询后的库存。', '查到了原订单，购买数量仍是 2。读取不会再次扣库存。', '回到初始库存，再练一遍'],
};
const examples = flow.filter(item => guide[item.id]);

export default function HttpOrderLesson({ guideURL }) {
  const [index, setIndex] = useState(0);
  const [sent, setSent] = useState(false);
  const item = examples[index];
  const trace = orderTraces[item.id];
  const [prompt, result, next] = guide[item.id];
  const post = item.method === 'POST';
  return <section className="panel lesson-panel"><h2>把购买写成一个 HTTP 请求</h2>
    <p>浏览器模拟 · 第 {index + 1} 步，共 {examples.length} 步</p>
    <p>{prompt}</p>
    <h3>你要发出的请求</h3>
    <pre><code>{requestText(item)}</code></pre>
    <details><summary>这几行分别是什么意思？</summary><p>{post
      ? '第一行用 POST 请求创建订单。接着是请求头：Content-Type 说明正文用 JSON 写，Idempotency-Key 是本次购买的重试标记。空行下面是正文，告诉后台买哪件商品、买多少。'
      : 'GET 表示读取。路径 /orders/1 末尾的 1 是订单编号。这次查询不用附上购买数量。'}</p>
      <p>X-Request-ID 是这次请求的编号。服务在响应头里带回相同编号，方便把请求、响应和日志对上。</p>
    </details>
    {!sent && <button type="button" className="btn primary" onClick={() => setSent(true)}>发送模拟请求</button>}
    <div role="status">{sent && <div className="product-reply"><strong>{item.status} {labels[item.status]}</strong>
      <pre><code>{responseText(item)}</code></pre><p>{result}库存 {item.stock} 本，订单 {item.orders} 笔。</p></div>}</div>
    {sent && <details className="course-stage"><summary>沿着这次请求找代码</summary>
      <p>{trace.answer}</p>
      <p>{trace.explanation}</p>
      {[['Go', trace.go], ['Java', trace.java]].map(([language, [path, ...lines]]) =>
        <div key={language}><h4>{language} · 关键片段</h4><pre><code>{lines.join('\n')}</code></pre>
          <a className="subtle-link" href={guideURL(path, 'trace-' + item.id)} target="_blank" rel="noopener">打开 {language} 源码，定位到这一段（新标签页）</a></div>)}
      <details><summary>可选 · 合上代码后回想</summary><ConceptQuestion lesson={trace} /></details>
    </details>}
    {sent && item.id === 'lookup' && <p><a className="subtle-link" href={chapterURL('advanced', 'http', 'order-flow')}>再看重试与库存不足 →</a></p>}
    {sent && <button type="button" className="btn" onClick={() => {
      setIndex((index + 1) % examples.length);
      setSent(false);
    }}>{next} →</button>}
  </section>;
}
