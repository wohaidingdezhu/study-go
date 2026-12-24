import { PracticeIntroduction } from './BookStart.jsx';
import { useEffect, useRef, useState } from 'react';

// 两份固定回复对应课程里的商品接口，浏览器练习可以在后端尚未启动时使用。
const examples = [
  {
    id: 1, status: '200 · 找到了', body: '{ "id": 1, "name": "Notebook", "stock": 5 }',
    explanation: 'id 是商品编号，name 是名称，stock 是剩余数量。这款笔记本还剩 5 本。',
  },
  {
    id: 999, status: '404 · 没找到', body: '{ "error": "not_found" }',
    explanation: '后台收到了查询，但没有找到 999 号商品。卖光的商品仍然查得到，只是 stock 为 0。',
  },
];

export default function ReadProduct({ task, save, guideURL }) {
  const [index, setIndex] = useState(0);
  // 先让学员读请求，再由点击揭开固定回复，对应浏览器先问、后台再答的顺序。
  const [sent, setSent] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reply = useRef(null);
  const item = examples[index];
  useEffect(() => {
    if (sent) reply.current?.focus();
  }, [index, sent]);

  async function finish() {
    setBusy(true);
    setError('');
    try {
      await save('查询示例中，1 号商品返回 200，库存 5 本。999 号商品返回 404，表示没有找到记录。');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (task.note && !replaying) return <div className="lesson-column">
    <div className="page-head"><h1>你完成了两次商品查询</h1></div>
    <section className="panel lesson-panel"><h2>回看这次练习</h2><p>{task.note}</p>
      <p>现在去看看回复里的库存从哪里来。你会看到两种商品，还可以亲手改变其中一种的数量。</p>
      <div className="actions"><a className="btn primary" href="#/tasks/product-table">下一课：打开商品表 →</a>
        <a className="subtle-link" href="#/review?from=read-product">复习本课</a>
        <button className="btn" onClick={() => { setIndex(0); setSent(false); setReplaying(true); }}>再练一次</button></div>
      <a className="subtle-link" href="#/tasks/stock">用 Go 和 Java 查库存</a>
    </section></div>;

  return <div className="lesson-column"><a className="back" href="#/today">← 今日学习</a>
    <div className="page-head"><div><h1>看懂商品库存</h1><p>网页模拟查询 · 第 {index + 1} 次，共 2 次</p></div></div>
    <PracticeIntroduction taskId={task.id} />
    <section className="panel lesson-panel" aria-label="商品查询练习">
      <h2>你问后台：有 {item.id} 号商品吗？</h2>
      <p><code>GET /products/{item.id}</code></p>
      <p>这是浏览器的<strong>请求</strong>。GET 表示读取，路径末尾的 {item.id} 是要查的商品编号。</p>
      {!sent ? <button className="btn primary" onClick={() => setSent(true)}>发送查询，看后台怎样回复</button> : <>
      <div className="product-reply" role="group" aria-label={`查询 ${item.id} 号的响应：${item.status}`} ref={reply} tabIndex={-1}><span>后台的回复（响应）</span><strong>{item.status}</strong><pre>{item.body}</pre>
        <details><summary>这几个英文词是什么意思？</summary><p>{index === 0
          ? 'id 是商品编号，name 是名称，stock 是库存（还剩多少）。每个词右边是它对应的值。'
          : 'error 表示查询遇到了问题；not_found 表示没有找到。'}</p></details></div>
      <p>{item.explanation}</p>
      {index === 0
        ? <button className="btn primary" onClick={() => setIndex(1)}>再查 999 号商品 →</button>
        : <div className="actions">
          <a className="btn primary" href="#/basics/sql">看图理解商品表 →</a>
          {task.note ? <button className="btn" onClick={() => setReplaying(false)}>结束回看</button>
            : <button className="btn" onClick={finish} disabled={busy}>{busy ? '正在保存…' : '保存示例，加入复习'}</button>}
        </div>}
      {error && <p role="alert" className="notice">{error}</p>}</>}
    </section><p className="lesson-foot"><a className="subtle-link" href={guideURL('docs/backend-first-lesson.md')}>看图解：前端、后端和数据库各做什么？</a></p></div>;
}
