import { useState } from 'react';

// 两笔历史购买指向同一种商品。查订单明细只读取商品名称，不会改变当前库存。
const orders = [
  { id: 101, product_id: 1, quantity: 1 },
  { id: 102, product_id: 1, quantity: 2 },
];

export default function OrderJoin({ products }) {
  const [column, setColumn] = useState('product_id');
  const [ranQuery, setRanQuery] = useState(false);
  // INNER JOIN 只留下满足 ON 条件的组合。本例商品编号唯一，每笔订单最多匹配一个商品。
  const rows = orders.flatMap(order => {
    const product = products.find(item => item.id === order[column]);
    return product ? [{ order, name: product.name }] : [];
  });
  return <details className="course-stage"><summary>订单只记了商品编号，怎样查出商品名？</summary>
    <p>这两笔历史订单分别买了 1 件和 2 件。先在订单表里找 102 号，再拿它的商品编号去上面的商品表找名称。SQL 的连接（JOIN）可以替你做这个配对。</p>
    <table className="product-table"><caption>订单表 orders · 两笔历史购买</caption>
      <thead><tr><th scope="col">订单号 id</th><th scope="col">商品号 product_id</th><th scope="col">件数 quantity</th></tr></thead>
      <tbody>{orders.map(order => <tr key={order.id}><th scope="row">{order.id}</th><td>{order.product_id}</td><td>{order.quantity}</td></tr>)}</tbody>
    </table>
    <div className="query-controls"><label>拿订单表的哪一列去匹配商品编号？
      <select value={column} onChange={event => { setColumn(event.target.value); setRanQuery(false); }}>
        <option value="product_id">商品号 product_id</option><option value="id">订单号 id</option>
      </select></label></div>
    <pre><code>{`SELECT orders.id, products.name, orders.quantity\nFROM orders\nJOIN products ON orders.${column} = products.id\nORDER BY orders.id;`}</code></pre>
    <p>点号左边是表名，右边是列名。ON 给出两行配对的条件，ORDER BY 让结果按订单号排列。先猜一猜会有几行。</p>
    <button className="btn" onClick={() => setRanQuery(true)}>查看配对结果</button>
    <div aria-live="polite">{ranQuery && <>
      <table className="product-table"><caption>查询结果 · {rows.length} 行</caption>
        <thead><tr><th scope="col">订单号</th><th scope="col">商品名</th><th scope="col">购买件数</th></tr></thead>
        <tbody>{rows.map(({ order, name }) => <tr key={order.id}><th scope="row">{order.id}</th><td>{name}</td><td>{order.quantity}</td></tr>)}</tbody>
      </table>
      <p>{column === 'product_id' ? '两笔订单都配到了 1 号笔记本，各保留一行。试着换成订单号再查，看看结果会怎样。'
        : '这里用 101、102 去找编号相同的商品，商品表里只有 1、2，所以返回零行。即使有商品恰好也叫 101 号，订单号相同也不能说明买的是它。换成商品号试试。'}</p>
      {column === 'product_id' && <a className="subtle-link" href="#/tasks/database">接着试：两人同时买最后一本，谁能留下订单？ →</a>}
    </>}</div>
  </details>;
}
