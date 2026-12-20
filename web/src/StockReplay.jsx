import { useState } from 'react';
import samples from './stock-samples.json';
import { stockRules, stockCases, stockBody, readStockRun, checkStock } from './stock-lab.js';

// 网页回放与学员粘贴的终端输出使用相同的核对规则，方便逐步定位问题。
function StockResult({ sample }) {
  const problem = checkStock(sample);
  return <div className="product-reply stock-result" role="status">
    <strong>库存 {sample.id} · {problem ? '结果不符' : '结果符合预期'}</strong>
    <dl>
      <dt>工具返回</dt><dd>{sample.evidence.length ? sample.evidence.map(item => item.id + ' · ' + item.text).join('、') : '0 条记录'}</dd>
      <dt>助手答复</dt><dd>{sample.text}</dd>
      <dt>最终引用</dt><dd>{sample.citations.join('、') || '无'}</dd>
    </dl>
    {problem || (sample.id === '999' ? '没有对应的商品记录，所以不能引用库存。' : '找到了商品记录，助手可以引用它。')}
  </div>;
}

const ruleNotes = {
  starter: '起步代码直接返回空结果。即使运行状态显示 succeeded（流程走完），助手仍可能答错。',
  zero: '|| 表示“或者”，== 表示“相等”。没有这一行，或者数量为 0，都会提前返回。哪个编号会被误判？',
  missing: '! 表示“取反”。只有 found 为假时才提前返回。再对比 2 号和 999 号的引用。',
  reversed: 'found 为真时表示有这一行。现在找到商品就提前返回，没找到反而会生成一条库存记录。',
};

export function StockReplay() {
  const [rule, setRule] = useState('starter');
  const [id, setId] = useState('2');
  const rows = samples[rule];
  const current = rows.find(row => row.id === id);
  const passed = rows.filter(row => !checkStock(row)).length;
  return <section className="panel lesson-panel stock-replay">
    <h2>换一个条件，看看助手怎么答</h2>
    <p>这里回放同一个 Go 工具的四种写法。点选就能对比，不用安装 Go。网页不会运行或修改你电脑上的代码。</p>
    <h3>先读懂查表这一行</h3>
    <pre><code>count, found := inventory[id]</code></pre>
    <p><code>inventory</code> 是按商品编号查数量的表。<code>:=</code> 创建两个变量，分别记下数量和有没有这行记录。没查到时，整数也会得到默认值 0。</p>
    <table className="product-table">
      <thead><tr><th>编号 id</th><th>数量 count</th><th>存在 found</th></tr></thead>
      <tbody>{stockCases.map(item => <tr key={item.id}><td>{item.id} · {item.label}</td>
        <td>{item.count ?? 0}</td><td>{item.count === null ? 'false（否）' : 'true（是）'}</td></tr>)}</tbody>
    </table>
    <h3>什么时候应该返回空结果？</h3>
    <p>先看起步代码为什么答错。再选一条 if 判断，条件成立就提前返回空结果，否则生成库存记录。试着让三个编号都通过。</p>
    <div className="actions" role="group" aria-label="选择 Go 判断条件">
      {Object.entries(stockRules).map(([name, expression]) =>
        <button key={name} className="btn" aria-pressed={rule === name} onClick={() => setRule(name)}>
          <code>{name === 'starter' ? expression : 'if ' + expression}</code>
        </button>)}
    </div>
    <pre><code>{stockBody(rule)}</code></pre>
    <p>{ruleNotes[rule]}</p>
    <h3 aria-live="polite">核对结果 · {passed} / 3 通过</h3>
    <div className="actions" role="group" aria-label="选择要查看的查询结果">
      {rows.map(row => <button className="btn" key={row.id} aria-pressed={id === row.id}
        onClick={() => setId(row.id)}>{row.id} 号 · {checkStock(row) ? '不符' : '通过'}</button>)}
    </div>
    <StockResult sample={current} />
    {passed === 3 && <p className="feedback">三次查询都符合预期。现在合上示例，在本机独立写一遍。第四项测试会检查助手还能不能查原来的手册。</p>}
    <details className="course-stage"><summary>读懂 return、nil 和 Evidence</summary>
      <p>这个函数交回两样东西，先是依据列表，再是错误。<code>return nil, nil</code> 表示没有记录，也没有出错。</p>
      <p><code>[]agentruntime.Evidence</code> 表示一组依据。外层花括号装列表，里面的一对花括号写一条记录。ID 用来引用，Text 给模型读。</p>
      <p><code>"stock-" + id</code> 拼出引用编号。<code>fmt.Sprintf</code> 把数量填到文字里的 <code>%d</code> 处。使用它之前记得在 import 括号里加一行 <code>"fmt"</code>。</p>
    </details>
    <details className="course-stage"><summary>选学 · 同一道查表题用 Java 怎么表示？</summary>
      <p>先只比较查表这一步。Java 的 OptionalInt 可以装一个整数，也可以为空。</p>
      <p>查 2 号，Go 得到 <code>0, true</code>，Java 用 <code>OptionalInt.of(0)</code> 表示找到了数量 0。两种写法都保留了“商品存在”这个信息。</p>
      <p>查 999 号，Go 得到 <code>0, false</code>，Java 用 <code>OptionalInt.empty()</code> 表示没查到。想一想，如果用 orElse(0) 把空值也换成 0，只看数字还能区分这两个商品吗？</p>
      <a className="subtle-link" href="#/tasks/stock" target="_blank" rel="noopener">打开双语言查库存练习，选择 Java（新标签页）</a>
    </details>
    {rule !== 'starter' && <button className="btn" onClick={() => { setRule('starter'); setId('2'); }}>收起答案，回到起步代码</button>}
  </section>;
}

export function StockRunCheck() {
  const [raw, setRaw] = useState('');
  let sample = null;
  let error = '';
  if (raw.trim()) {
    try {
      sample = readStockRun(JSON.parse(raw));
      if (!sample) error = '请确认是库存 1、2 或 999 的完整三步记录，包含工具请求、返回和最终答复。';
    } catch {
      error = '读不出 JSON。只复制一次 go run 输出，从第一个 { 到最后一个 }，不要带命令或测试日志。';
    }
  }
  return <details className="course-stage stock-check">
    <summary>选做 · 粘贴我的 Go 运行结果，检查哪里不对</summary>
    <label htmlFor="stock-output">粘贴一次库存查询的完整 JSON 输出（仅在当前页面核对，不保存）</label>
    <textarea id="stock-output" rows={5} value={raw} maxLength={20000} onChange={event => setRaw(event.target.value)} />
    {error && <p className="feedback" role="status">{error}</p>}
    {sample && <StockResult sample={sample} />}
    {raw && <button className="btn" onClick={() => setRaw('')}>清空，换一次输出</button>}
  </details>;
}
