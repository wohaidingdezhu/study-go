import { useState } from 'react';
import calls from './stock-calls.json';

// 每组都是 stock_mcp.py --demo 的一问一答。测试会把请求再发给本地服务核对响应。
const explanations = {
  1: '有商品记录，数量为 5。可以回答“还剩 5 本”。下单时仍要再核对库存。',
  2: '找到铅笔，数量恰好为 0。可以说“铅笔卖完了”。数字 0 也是查询结果。',
  999: '查询已执行，但没有这个编号的记录。应该请顾客核对商品号，不能说“卖完了”。',
  abc: '工具需要正整数。参数检查没有通过，程序在查库存前就停了下来。',
};

export default function StockReplay() {
  const [index, setIndex] = useState(1);
  const [request, reply] = calls[index];
  const product = request.params.arguments.id;
  const result = reply.error ? reply.error.message : reply.result.content[0].text;
  return <section className="stock-replay">
    <h2>换个商品号，看看工具怎么回</h2>
    <p>回放本机示例的四次调用。先看 2 号，再点 999，对比助手能说什么。</p>
    <div className="scene-steps" role="group" aria-label="选择商品号">
      {calls.map(([call], i) => <button type="button" key={call.id} aria-pressed={i === index}
        onClick={() => setIndex(i)}>{call.params.arguments.id}</button>)}
    </div>
    <div className="scene-note" aria-live="polite" aria-atomic="true">
      <strong>请求 {request.id} · {reply.error ? '参数错误' : '工具返回'} · {result}</strong>
      {explanations[product]}
    </div>
    <details className="language-run">
      <summary>对照原始消息中的两个 id</summary>
      <p>外层 id 是消息编号 {request.id}，回复也带着它。arguments 里的 id 是传给库存工具的商品号 {product}。</p>
      <strong>发出的请求</strong><pre>{JSON.stringify(request, null, 2)}</pre>
      <strong>收到的回复</strong><pre>{JSON.stringify(reply, null, 2)}</pre>
    </details>
  </section>;
}
