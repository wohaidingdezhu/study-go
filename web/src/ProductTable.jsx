import { useState } from 'react';
import OrderJoin from './OrderJoin.jsx';

// 每一步先给出一个具体动作，再展示观察结果。自由练习沿用同一张表。
const steps = [
  { id: 1, action: '查一查笔记本', prompt: '先找“笔记本”这一行。点一下，看看后台读到了几本。' },
  { id: 1, sale: true, action: '卖出一本笔记本', prompt: '如果现在卖出一本，表里哪个数字会变？先猜，再点。' },
  { id: 2, action: '查一查铅笔', prompt: '现在看第二行：店里登记了铅笔，但库存写着 0。查它会得到什么？' },
  { id: 999, action: '查一查 999 号商品', prompt: '表里没有 999 这个编号。查它，和刚才查铅笔有什么区别？' },
];

const initialProducts = [{ id: 1, name: '笔记本', stock: 5 }, { id: 2, name: '铅笔', stock: 0 }];
const fieldNames = { name: '名称', stock: '库存' };

// SELECT 决定返回哪些列，WHERE 决定哪些行可以进入结果。编号来自页面上的固定选项。
function queryText(id, fields) {
  return `SELECT ${fields.join(', ')}\nFROM products\nWHERE id = ${id};`;
}

export default function ProductTable() {
  // 网页只模拟这一张表。刷新会重置库存；配套 SQL 可在真正的 SQLite 中执行。
  const [products, setProducts] = useState(initialProducts);
  const [id, setId] = useState(1);
  const [columns, setColumns] = useState('name,stock');
  const fields = columns.split(',');
  const [result, setResult] = useState(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [free, setFree] = useState(false);
  const [answer, setAnswer] = useState('');
  const step = steps[stepIndex];

  function lookup(id, fields = ['name', 'stock']) {
    const row = products.find((product) => product.id === id);
    setResult({
      sql: queryText(id, fields), fields, row,
      message: row ? `找到了 ${id} 号商品。对照上面的原表，库存没有改变。` : `原表里找不到 ${id} 号，结果有列名，下面没有记录。`,
    });
  }

  function sell(id) {
    // 对照 SQL 的两个条件：编号相同，而且当前库存足够，才更新对应的一行。
    const row = products.find((product) => product.id === id);
    const canSell = row && row.stock >= 1;
    if (canSell) setProducts(products.map((item) => item.id === id ? { ...item, stock: item.stock - 1 } : item));
    setResult({
      sql: `UPDATE products SET stock = stock - 1 WHERE id = ${id} AND stock >= 1;`,
      message: canSell ? `改了 1 行：${row.name}从 ${row.stock} 件变成 ${row.stock - 1} 件。再查一次核对。`
        : '改了 0 行。可能是没有这个编号，也可能是库存不足。再按编号执行查询，就能区分这两种情况。',
    });
  }

  function restart() {
    setProducts(initialProducts);
    setStepIndex(0);
    setAnswer('');
    setFree(false);
    setResult(null);
    setColumns('name,stock');
    setId(1);
  }

  const lastResult = <div aria-live="polite">{result && <div className="product-reply">
      {result.fields && <table className="product-table"><caption>查询结果 · 返回 {result.row ? 1 : 0} 行</caption>
        <thead><tr>{result.fields.map((key) => <th key={key} scope="col">{fieldNames[key]}（{key}）</th>)}</tr></thead>
        <tbody>{result.row && <tr>{result.fields.map((key) => <td key={key}>{result.row[key]}</td>)}</tr>}</tbody></table>}
      <strong>{result.message}</strong>
      {result.fields?.includes('stock') && <details key={result.sql}><summary>这次查询到了网页上，会显示什么？</summary>
        {/* SELECT 只返回行和列。下面的状态码和顾客提示是本课商品接口对结果的解释。 */}
        {result.row ? <>
          <p>数据库返回 1 行，库存格里是 <code>{result.row.stock}</code>。后台找到了商品，回复 <code>200</code>（查询成功）。</p>
          <p>顾客看到「{result.row.stock === 0 ? '已售罄' : `还剩 ${result.row.stock} 件`}」。</p>
        </> : <>
          <p>数据库返回 0 行，连库存格都没有。后台按这个编号找不到商品，回复 <code>404</code>（没有找到）。</p>
          <p>顾客看到「没有找到这个商品」。</p>
        </>}
      </details>}
      {(!free || !result.fields) && <details><summary>看看这一步的 SQL 指令</summary>
        <p>{result.fields ? 'SELECT 选列，FROM 指定商品表，WHERE 按编号找行。' : 'UPDATE 改记录，SET 写入新库存，WHERE 只选编号相同且还有库存的行。'}</p>
        <pre>{result.sql}</pre></details>}</div>}</div>;

  return <section className="panel lesson-panel"><h2>文具店的商品表</h2>
    <p>假设你开了一家文具店，需要记住每种商品还剩多少。后台把这些记录放进<strong>数据库</strong>，以后还能找出来。这是其中的一张表。库存就是还能卖多少。</p>
    <table className="product-table"><caption>原表 products · 浏览器模拟，刷新恢复初始库存</caption>
      <thead><tr><th scope="col">商品编号</th><th scope="col">商品名称</th><th scope="col">库存（件）</th></tr></thead>
      <tbody>{products.map((product) => <tr key={product.id}><th scope="row">{product.id}</th><td>{product.name}</td><td>{product.stock}</td></tr>)}</tbody>
    </table>
    {!free && lastResult}
    {!free && step && <div><h3>第 {stepIndex + 1} 步，共 {steps.length} 步</h3><p>{step.prompt}</p>
      <button className="btn primary" onClick={() => {
        if (step.sale) sell(step.id);
        else lookup(step.id);
        setStepIndex(stepIndex + 1);
      }}>{step.action}</button></div>}
    {free && <><h3>拼出你的第一条 SQL 查询</h3>
      <p>顾客问铅笔还剩几支。选铅笔的编号，只带回库存。执行前先猜猜，结果会有几行、几列？</p>
      <div className="query-controls"><label>查哪个编号（id）
      <select value={id} onChange={(event) => { setId(Number(event.target.value)); setResult(null); }}>
        {[1, 2, 999].map((number) => <option key={number} value={number}>{number} 号</option>)}
      </select></label><label>返回哪些列
        <select value={columns} onChange={(event) => { setColumns(event.target.value); setResult(null); }}>
          <option value="name,stock">名称和库存</option><option value="stock">只看库存</option><option value="name">只看名称</option>
        </select></label></div>
      <p>SQL 是写给数据库的指令。下面三行依次表示「带回哪些列」「去哪张表」「找哪个编号」。</p>
      <pre aria-label="待执行的查询"><code>{queryText(id, fields)}</code></pre>
      <div className="actions"><button className="btn primary" onClick={() => lookup(id, fields)}>执行查询</button></div></>}
    {free && lastResult}
    {!free && !step && <div><h3>换个商品，试试自己能不能判断</h3>
      <p>店里登记了橡皮，库存写着 0。顾客查询橡皮时，网页该怎么说？</p>
      <div className="actions">{['橡皮卖光了', '没有找到橡皮'].map((choice) => <button className="btn" key={choice}
        aria-pressed={choice === answer} onClick={() => setAnswer(choice)}>{choice}</button>)}</div>
      <p className="feedback" role="status">{answer && (answer === '橡皮卖光了'
        ? '对。能查到橡皮这一行，就知道店里有这种商品。库存为 0 表示暂时卖光了。'
        : '再想想铅笔那一行：商品名称能查到吗？还有几件可卖？你可以重新选。')}</p>
    </div>}
    {!free && <p className="lesson-foot"><button className="btn" onClick={() => { setFree(true); setResult(null); }}>自己选商品练习</button></p>}
    {free && result?.fields && id === 2 && columns === 'stock' && <p className="feedback">你查出了一行一列，格子里的 0 表示铅笔卖光了。现在只把编号换成 999，再执行一次，还会有这个格子吗？</p>}
    {free && result?.fields && id === 999 && <details className="course-stage"><summary>查不到时，Go 和 Java 怎么告诉网页？</summary>
      <p>本项目的两个入门服务都在内存里按编号找商品。下面摘出各自判断编号的几行。整个查询流程遇到找不到的编号，都会给网页回 404（没有找到）。</p>
      <h4>Go · 返回错误，由处理请求的代码回复网页</h4><pre><code>{'// id 是顾客要查的编号，s.product.ID 是保存的编号。\nif id != s.product.ID {\n    return Product{}, ErrNotFound\n}'}</code></pre>
      <h4>Java · 抛出带有状态码的异常</h4><pre><code>{'// product.id() 取出保存的编号，!= 表示两者不同。\nif (product.id() != id) {\n    throw new Rejected(404, "not_found");\n}'}</code></pre>
    </details>}
    {free && <><details className="course-stage"><summary>改动库存，再查一次</summary><p>下面的按钮会尝试卖出当前所选商品。观察原表，再执行上面的查询核对。</p>
      <button className="btn" onClick={() => sell(id)}>卖出 1 件</button></details>
      <p className="lesson-foot"><button className="btn" onClick={restart}>恢复初始库存，重新跟练</button></p></>}
    <OrderJoin products={products} />
  </section>;
}
