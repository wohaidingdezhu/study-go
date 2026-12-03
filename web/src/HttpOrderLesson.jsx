import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';
import { orderTraces } from './http-order-traces.js';

// 固定示例对应两种语言的内存服务。把发送和看结果分开，让学员先读自己将要发出的请求。
const examples = [
  { request: 'POST /orders', quantity: 0, trace: 'invalid', status: '400 Bad Request', body: '{"error":"invalid_order"}',
    prompt: '店里有 5 本。顾客选了 1 号商品，却填了 0 本。先猜后台会不会创建订单。',
    result: '后台读懂了 JSON，但数量必须在 1 到 100 之间。订单仍是 0 笔，库存仍是 5 本。',
    next: '只把数量改成 2 本' },
  { request: 'POST /orders', quantity: 2, trace: 'created', status: '201 Created', body: '{"id":1,"productId":1,"quantity":2}',
    prompt: '这次请求头和商品编号都一样，只有 quantity 变成了 2。发送后，去哪里找新订单的地址？',
    result: '后台创建了第 1 笔订单，库存剩 3 本。响应头 Location 给出了以后查询这笔订单的路径。',
    next: '用 Location 准备查询订单' },
  { request: 'GET /orders/1', trace: 'lookup', status: '200 OK', body: '{"id":1,"productId":1,"quantity":2}',
    prompt: '现在用 GET 读取刚才的订单。先猜这次查询会不会再扣 2 本。',
    result: '查到了原来的订单 1，购买数量仍是 2。读取订单后，库存还是 3 本，订单还是 1 笔。',
    next: '回到初始库存，再练一遍' },
];

export default function HttpOrderLesson({ guideURL }) {
  const [index, setIndex] = useState(0);
  const [sent, setSent] = useState(false);
  const item = examples[index];
  const trace = orderTraces[item.trace];
  const post = item.quantity !== undefined;
  return <section className="panel lesson-panel"><h2>把购买写成一个 HTTP 请求</h2>
    <p>浏览器模拟 · 第 {index + 1} 步，共 3 步</p>
    <p>{item.prompt}</p>
    <h3>你要发出的请求</h3>
    <pre><code>{item.request}{post && `\nContent-Type: application/json\nIdempotency-Key: lesson-1\n\n{"productId":1,"quantity":${item.quantity}}`}</code></pre>
    <details><summary>这几行分别是什么意思？</summary><p>{post
      ? '第一行用 POST 请求创建订单。接着是请求头：Content-Type 说明正文用 JSON 写，Idempotency-Key 是本次购买的重试标记。空行下面是正文，告诉后台买哪件商品、买多少。'
      : 'GET 表示读取。路径 /orders/1 末尾的 1 是订单编号。这次查询不用附上购买数量。'}</p></details>
    {!sent && <button type="button" className="btn primary" onClick={() => setSent(true)}>发送模拟请求</button>}
    <div role="status">{sent && <div className="product-reply"><strong>{item.status}</strong>
      <pre><code>{index === 1 ? 'Location: /orders/1\n\n' : ''}{item.body}</code></pre><p>{item.result}</p></div>}</div>
    {sent && <details className="course-stage"><summary>沿着这次请求找代码</summary>
      <ConceptQuestion lesson={trace} title="先选你会找的地方">
        <p>{trace.explanation}</p>
        {[['Go', trace.go], ['Java', trace.java]].map(([language, [path, ...lines]]) =>
          <div key={language}><h4>{language} · 关键片段</h4><pre><code>{lines.join('\n')}</code></pre>
            <a className="subtle-link" href={guideURL(path, 'trace-' + item.trace)} target="_blank" rel="noopener">打开 {language} 源码，定位到本题（新标签页）</a></div>)}
      </ConceptQuestion>
    </details>}
    {sent && <button type="button" className="btn" onClick={() => {
      setIndex((index + 1) % examples.length);
      setSent(false);
    }}>{item.next} →</button>}
  </section>;
}
