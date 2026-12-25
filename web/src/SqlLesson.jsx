import { useEffect, useState } from 'react';
import { initialProducts, orders } from './sql-course.js';
import { lessons } from './sql-lessons.js';

function Table({ caption, columns, rows, filterId }) {
  return <table className="sql-table">
    <caption>{caption}</caption>
    <thead><tr>{columns.map((key, i) => <th scope="col" key={i}>{key}</th>)}</tr></thead>
    <tbody>{rows.map((row, i) => <tr key={i} className={filterId != null && row[0] === filterId ? 'sql-match' : undefined}>
      {row.map((value, j) => <td key={j}>{value ?? <em>NULL</em>}</td>)}
    </tr>)}</tbody>
  </table>;
}
function Source({ caption, records, filterId }) {
  // 只在按编号查商品的示例标记原表。查询结果始终来自 SQLite。
  const match = records.some(record => record.id === filterId);
  const suffix = filterId == null ? '' : match ? ' · 匹配 1 行' : ' · 没有匹配行';
  return <Table caption={caption + suffix} filterId={filterId} columns={Object.keys(records[0])} rows={records.map(Object.values)} />;
}

function hint(error) {
  if (/no such table/.test(error)) return '找不到这张表。每次都从 products 和 orders 两张原表开始。';
  if (/no such column/.test(error)) return '找不到这个列名。对照表头检查拼写，文字值要加英文单引号。';
  if (/UNIQUE/.test(error)) return '编号重复了。新增商品要用新编号，例如 3。';
  if (/FOREIGN KEY/.test(error)) return '订单必须指向存在的商品。检查商品编号，或保留已经被订单引用的商品。';
  if (/CHECK/.test(error)) return '数据不符合表的规则。库存不能为负，购买数量必须大于 0。';
  if (/NOT NULL/.test(error)) return '有必填列缺少值，请对照列名补齐。';
  if (/syntax|incomplete/.test(error)) return '检查关键词、括号和英文标点。两条指令之间要用英文分号隔开。';
  return '可以恢复示例再试。';
}

function Demo({ example }) {
  const original = example.lines.map(([code]) => code).join('\n');
  const [draft, setDraft] = useState(original);
  const [request, run] = useState({ text: original });
  const [response, receive] = useState(null);
  // 只把本次请求的结果放到图下。切换例子或翻页时丢弃旧线程和旧结果。
  useEffect(() => {
    let worker;
    let timer;
    function stop() { clearTimeout(timer); worker?.terminate(); }
    function finish(data) { stop(); receive({ ...data, request }); }
    try {
      worker = new Worker(new URL(__SQL_WORKER__, document.baseURI));
      worker.onmessage = ({ data }) => finish(data);
      worker.onerror = () => finish({ error: 'SQLite 加载失败，请检查网络并重试。' });
      timer = setTimeout(() => finish({ error: '等待超过 15 秒，请检查网络或简化查询。' }), 15000);
      worker.postMessage(request.text);
    } catch { finish({ error: '浏览器未能启动 SQLite。请刷新页面重试。' }); }
    return stop;
  }, [request]);
  const busy = response?.request !== request;
  const custom = request.text !== original;
  function reset() { setDraft(original); run({ text: original }); }

  return <>
    <div className="annotated-code" aria-label="逐行读 SQL">{example.lines.map(([code, comment], i) =>
      <div key={i}><code>{code}</code><span>{comment}</span></div>)}</div>
    <details className="sql-edit">
      <summary>自己改一行 SQL</summary>
      <p>只在本页运行。每次重新建表，如果想看修改后的数据，请把查询也写在同一次运行里。离开本例会清空编辑内容。</p>
      <textarea aria-label="编辑 SQL" spellCheck="false" maxLength={3000} rows={Math.min(10, example.lines.length + 2)}
        value={draft} onChange={event => setDraft(event.target.value)} />
      <div className="actions">
        <button className="btn" disabled={!draft.trim() || busy} onClick={() => run({ text: draft })}>运行 SQL ↓</button>
        <button className="btn" onClick={reset}>恢复示例</button>
      </div>
    </details>
    <section className="sql-output" aria-live="polite" aria-busy={busy}>
      {busy ? '正在浏览器中运行 SQLite…' : response.error ? <>
        <strong>{hint(response.error)}</strong><p>{response.error}</p>
        <button className="btn" onClick={reset}>重新运行原例</button>
      </> : <>
        <strong>{custom ? '你上次运行的结果' : '示例运行结果'} · SQLite</strong>
        {response.results.map((table, i) => <Table key={i} {...table}
          caption={[(custom ? '' : example.captions?.[i]), table.rows.length + ' 行', table.columns.length + ' 列'].filter(Boolean).join(' · ')} />)}
        {!response.results.length && <p>没有返回结果表。想看商品表时，在末尾加上 <code>SELECT * FROM products;</code> 再一起运行。</p>}
        {custom ? <button className="btn" onClick={reset}>回到原例和讲解</button> : <p>{example.note}</p>}
      </>}
    </section>
  </>;
}

function BackendExample() {
  return <>
    <h2>从结果表读到响应</h2>
    <pre><code>{'{"id":1,"name":"笔记本","stock":5}'}</code></pre>
    <p>下面两段摘出查商品时的关键步骤。$1 和 ? 都是留给参数的位置。后端把编号单独交给数据库驱动，驱动负责传值。</p>
    <h2>Go · 按列的顺序接收</h2>
    <pre><code>{`// 这里的 id 是程序收到的商品号
row := s.db.QueryRow(ctx,
    "SELECT id, name, stock FROM products WHERE id = $1", id)
// & 表示把要填写的变量地址交给 Scan
err := row.Scan(&product.ID, &product.Name, &product.Stock)`}</code></pre>
    <p>第一列写入 ID，第二列写入 Name，第三列写入 Stock。err 保存读取时遇到的错误。查不到记录时会得到 pgx.ErrNoRows，库存是 0 则可以正常读取。</p>
    <h2>Java · 按列的名字接收</h2>
    <pre><code>{`// 最后的 id 传给问号，row 代表查到的一行
jdbc.query("SELECT id, name, stock FROM products WHERE id = ?",
    (row, index) -> new Product(
        row.getLong("id"),
        row.getString("name"),
        row.getInt("stock")), id)`}</code></pre>
    <p>箭头右边把一行变成一个 Product 商品对象。getLong 和 getInt 读整数，getString 读文字。如果列表为空，服务返回 404，表示找不到商品。</p>
    <p>接到 Agent 工具时，工具把同一个商品编号交给后端。只有查到了这行记录，助手才有依据说“还剩 5 本”。</p>
  </>;
}

export default function SqlLesson({ step }) {
  const [index, select] = useState(0);
  const { title, intro, source, flow, examples, detail } = lessons[step];
  return <>
    <h1>{title}</h1><p>{intro}</p>
    <figure className="book-diagram">
      <figcaption>{step === 'create' ? '从空表到第一条记录' : '沿着数据读这段 SQL'}</figcaption>
      {source && <Source caption="订单表 orders" records={orders} />}
      {source !== 'orders' && step !== 'create' && <Source caption="原表 products" records={initialProducts} filterId={examples[index].filterId} />}
      <ol className="sql-flow">{flow.map(label => <li key={label}>{label}</li>)}</ol>
      {examples.length > 1 && <div className="scene-steps" role="group" aria-label="切换示例">
        {examples.map(({ label }, i) => <button key={label} aria-pressed={index === i} onClick={() => select(i)}>{label}</button>)}
      </div>}
      <Demo key={index} example={examples[index]} />
    </figure>
    <p className="book-summary">{detail}</p>
    {step === 'backend' && <BackendExample />}
  </>;
}
