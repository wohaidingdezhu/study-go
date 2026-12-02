import { useState } from 'react';

const products = {
  1: { name: '笔记本', unit: '本', stock: 5 },
  2: { name: '笔', unit: '支', stock: 2 },
};

export default function CartCheck() {
  const [lastQuantity, setLastQuantity] = useState(4);
  const [prediction, setPrediction] = useState(null);
  const lines = [[1, 2], [2, 1], [1, lastQuantity]];

  // 每次预检都从原库存重新计算。同一个编号第二次出现时，只用这辆车的剩余量。
  const remaining = new Map();
  const checks = lines.map(([id, quantity]) => {
    const { name, stock, unit } = products[id];
    const before = remaining.get(id) ?? stock;
    const enough = before >= quantity;
    if (enough) remaining.set(id, before - quantity);
    return { name, quantity, unit, before, enough };
  });
  const canFulfill = checks.every(row => row.enough);
  return <section className="panel lesson-panel"><h2>同款分两行，整车买得齐吗？</h2>
    <p>店里有 5 本笔记本和 2 支笔。结算前，后台先用一份库存副本试算购物车。这叫<strong>预检</strong>，做完后店里的库存仍是 5 本和 2 支。</p>
    <table className="product-table"><caption>这辆购物车</caption>
      <thead><tr><th scope="col">加购顺序</th><th scope="col">想买多少</th>{prediction !== null && <th scope="col">在副本上试算</th>}</tr></thead>
      <tbody>{checks.map(({ name, quantity, unit, before, enough }, i) =>
        <tr key={i}><th scope="row">第 {i + 1} 行 · {name}</th><td>{quantity} {unit}</td>
          {prediction !== null && <td>{enough ? `${before} − ${quantity} = ${before - quantity} ${unit}` : `只剩 ${before} ${unit}，少 ${quantity - before} ${unit}`}</td>}</tr>)}</tbody>
    </table>
    {prediction === null ? <><p>算到第三行时，还能分给笔记本多少库存？选一个结果核对。</p>
      <div className="actions">{[true, false].map(answer => <button key={String(answer)} className="btn"
        onClick={() => setPrediction(answer)}>{answer ? '整车买得齐' : '整车买不齐'}</button>)}</div></> : <>
      <p role="status" className="feedback">{prediction === canFulfill ? '猜对了。' : '看第一行和第三行：它们用的是同一份笔记本库存。'}
        {canFulfill ? '最后 3 本刚好够，函数返回 true。' : '第一行已分走 2 本，第三行要 4 本，函数返回 false。'}</p>
      <button className="btn primary" onClick={() => { setLastQuantity(lastQuantity === 4 ? 3 : 4); setPrediction(null); }}>
        把最后一行改成 {lastQuantity === 4 ? 3 : 4} 本，再猜一次 →</button>
      <details className="course-stage"><summary>Go 和 Java 怎么逐行检查？</summary>
        <p>下面摘出本例的循环。remaining 是库存副本，lines 是购物车。例子中的编号都在表里，数量都是正数。</p>
        <h3>Go</h3><pre><code>{'for _, line := range lines {\n    // _ 跳过行的位置，line 是当前行。\n    left := remaining[line.ProductID]\n    if line.Quantity > left {\n        return false\n    }\n    remaining[line.ProductID] = left - line.Quantity\n}'}</code></pre>
        <h3>Java</h3><pre><code>{'for (Line line : lines) {\n    // 用当前行的商品编号查副本，再比较本行数量。\n    int left = remaining.get(line.productId());\n    if (line.quantity() > left) {\n        return false;\n    }\n    remaining.put(line.productId(), left - line.quantity());\n}'}</code></pre>
      </details></>}
  </section>;
}
