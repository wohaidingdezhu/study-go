import { useState } from 'react';
import manual from '../../labs/stack/agentruntime/testdata/printer.json';
import { evaluatePrinter, printerEntry, printerKeywords } from './printer-lab.js';

function QueryResult({ row }) {
  return <div className="product-reply printer-result" role="status">
    <strong>{row.label} · {row.verdict}</strong>
    <p>{row.hits.length ? '命中关键词「' + row.hits.join('」「') + '」' : '没有一个关键词完整出现在问题中。'}</p>
    <p>工具返回 · {row.found ? '1 条，' + manual.id + '，' + manual.text : '0 条资料'}</p>
    <p>答复引用 · {row.found ? manual.id : '无'}</p>
    {row.verdict === '漏检' && <p>这台设备适用手册，却没查到。看看店员用了哪种叫法，把它补到同一条手册里。</p>}
    {row.verdict === '误检' && <p>不该用这条手册，却查到了。找出上面命中的词，换成只指这台设备的说法。</p>}
  </div>;
}

export default function PrinterLab({ onWriteNote }) {
  const [input, setInput] = useState('蓝色标签打印机');
  const [attempt, setAttempt] = useState(null);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState('');
  const result = attempt?.result;

  function changeInput(value) {
    setInput(value);
    // 输入已改动，收起上一轮输出，避免把旧成绩看成新关键词的效果。
    setAttempt(null);
    setError('');
  }

  function run(value) {
    setInput(value);
    setError('');
    const parsed = printerKeywords(value);
    if (parsed.error) return setError(parsed.error);
    const next = evaluatePrinter(manual, parsed.keywords);
    const failed = next.rows.findIndex(row => row.verdict !== '通过');
    setSelected(failed < 0 ? 0 : failed);
    setAttempt({ keywords: parsed.keywords, result: next });
  }

  return <section className="printer-lab">
    <h3>动手给助手补一条手册</h3>
    <p>店员把蓝色标签打印机简称为“蓝标机”。蓝色收银打印机是另一台设备，不能套用这份手册。</p>
    <p>添加前，问“{manual.cases[0].question}”，工具返回 0 条，助手没有引用。现在给它加上这段原文。</p>
    <blockquote>{manual.text}<br /><code>{manual.id}</code> · 这条资料的编号</blockquote>
    <p>先用默认关键词试一次。问题里只要完整出现其中一个词，就能查到手册。浏览器模拟这条规则，不会改动本机文件。</p>
    <form onSubmit={event => { event.preventDefault(); run(input); }}>
      <label htmlFor="printer-words">关键词（多个词用逗号隔开）</label>
      <input id="printer-words" value={input} maxLength={100} onChange={event => changeInput(event.target.value)} />
      <div className="actions">
        <button className="btn primary">{result ? '再次核对 4 个问题' : '加入手册，查 4 个问题'}</button>
        <button type="button" className="btn" onClick={() => run('打印机')}>试试宽泛的词“打印机”</button>
        <button type="button" className="btn" onClick={() => changeInput('蓝色标签打印机')}>重置关键词</button>
      </div>
      {error && <p role="alert" className="feedback">{error}</p>}
    </form>
    {result && <>
      <h3 aria-live="polite">通过 {result.passed} / {result.rows.length} · 点问题看原因</h3>
      <div role="group" aria-label="四个检索问题" className="printer-rows">
        {result.rows.map((row, index) => <button key={row.label} type="button" className="btn"
          aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <span>{row.question}</span><strong>{row.verdict}</strong>
        </button>)}
      </div>
      <QueryResult row={result.rows[selected]} />
      <details className="course-stage"><summary>这次的精确率和召回率怎么算？</summary>
        <p>把每个问题“是否该返回这条手册”当作一次判断。</p>
        <p>精确率看查到的有多少查对了。{result.totalHits
          ? '有 ' + result.totalHits + ' 个问题查到手册，其中 ' + result.correctHits + ' 个确实需要它。精确率为 ' + result.correctHits + ' / ' + result.totalHits + '。'
          : '这次没有问题查到手册，分母为 0，暂不计算。'}</p>
        <p>召回率看该查到的找回了多少。{result.relevant} 个问题需要这条手册，实际找回 {result.correctHits} 个。召回率为 {result.correctHits} / {result.relevant}。</p>
        <p>只测四个问题不能代表所有问法。例如“蓝标机怎么换纸？”也可能命中，但这条手册只讲卡纸。引用后仍要核对原文。</p>
      </details>
      {result.passed === result.rows.length
        ? <p className="feedback">四题都通过了。合上示例，解释为什么只用“打印机”会误检，再到本机验证。</p>
        : <p>回到关键词框改一处，再查一次。目标是两种叫法都能命中，另外两题都不返回资料。</p>}
      <details className="course-stage"><summary>看本轮关键词对应的 Go 写法</summary>
        <pre><code>{printerEntry(manual, attempt.keywords)}</code></pre>
        <p><code>[]string</code> 是字符串切片，这里装着几个叫法。<code>Evidence</code> 依次保存编号和手册原文。只改前面的关键词，后面的资料仍是同一条。</p>
        <p>这是当前尝试的代码。四题都通过后，再把这一行放到本机的 runbooks 列表里。</p>
      </details>
      <button className="btn" type="button" onClick={onWriteNote}>去记录我的观察</button>
    </>}
  </section>;
}
