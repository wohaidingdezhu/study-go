import AccessLab from './AccessLab.jsx';
import StockReplay from './StockReplay.jsx';
import { Journey } from '../BookDiagram.jsx';
import { bookOrigin, chapterURL } from '../backend-book.js';
import { guideURL } from '../navigation.jsx';
import ShopReplay from './ShopReplay.jsx';
import OrderFlow from './OrderFlow.jsx';
import OrderLife from './OrderLife.jsx';
import AgentApproval from './AgentApproval.jsx';
import { lessons, diagramFor } from './content.js';

export default function TopicPage({ group, position, taskId, caseId, onCaseChange }) {
  const [step, name, english] = group.topics[position];
  const lesson = lessons[step];
  const { source, code, practice, task } = lesson;
  // 根据源码文本定位，行号随注释增减仍能找到。保留来源以便从源码一步回到专题。
  const origin = bookOrigin('advanced', step, caseId);
  const url = guideURL(source, 'line:' + code[0][0], origin, taskId);
  return <>
    {group.id === 'shop' && <div className="shop-path">
      <strong>文具店助手 · 第 {position + 1} / {group.topics.length} 课</strong>
      <a className="subtle-link" href={guideURL('go/cmd/ai-shop/README.md', '', origin, taskId)}>本机运行指南 →</a>
    </div>}
    <h1>{lesson.title}</h1>
    <p><strong>{name}（{english}）</strong> {lesson.meaning}</p>
    <p>{lesson.example}</p>
    <figure className="book-diagram"><Journey diagram={diagramFor(lesson)} /></figure>
    {['shop-stream', 'shop-tool', 'shop-rag'].includes(step) && <ShopReplay key={step} lesson={step} />}
    {step === 'order-flow' && <OrderFlow caseId={caseId} onCaseChange={onCaseChange} taskId={taskId} />}
    {step === 'order-state' && <OrderLife caseId={caseId} onCaseChange={onCaseChange} taskId={taskId} />}
    {step === 'agent-approval' && <AgentApproval caseId={caseId} onCaseChange={onCaseChange} />}
    {lesson.demo && <AccessLab key={lesson.demo} step={lesson.demo} />}
    {step === 'mcp' && <StockReplay />}
    <h2>跟着项目读代码</h2>
    {lesson.sourceNote && <p>{lesson.sourceNote}</p>}
    <div className="annotated-code language-lines">
      {code.map(([line, explanation]) => <div key={line}><code>{line}</code><span>{explanation}</span></div>)}
    </div>
    <a className="book-source subtle-link" href={url}>定位到源码 · {source.split('/').at(-1)} ↗</a>
    {lesson.java && <details className="language-run">
      <summary>{lesson.java.label || '对照 Java 的写法'}</summary>
      <p>{lesson.java.note}</p>
      <a className="subtle-link" href={guideURL(lesson.java.path, 'line:' + lesson.java.start, origin, taskId)}>定位到 Java 源码 ↗</a>
      {lesson.java.run && <>
        <p>{lesson.java.run}</p>
        <pre><code>java {lesson.java.path}</code></pre>
      </>}
    </details>}
    <p className="book-summary"><strong>容易混淆的地方</strong>{lesson.boundary}</p>
    {practice && <details className="language-run">
      <summary>在电脑上验证</summary>
      <p>在项目根目录运行。{practice[0]}</p><pre><code>{practice[1]}</code></pre>
      <p>{practice[2]}</p>
    </details>}
    <div className="topic-related">
      {step === 'shop-tool' && <a className="subtle-link" href={chapterURL('advanced', taskId, 'agent-approval')}>从查库存到申请取消 · 人工确认 →</a>}
      {step === 'agent-approval' && <>
        <a className="subtle-link" href={chapterURL('advanced', taskId, 'order-state')}>看懂订单状态与回补 →</a>
        <a className="subtle-link" href={guideURL('labs/stack/orderlife/README.md', '', origin, taskId)}>运行 Go 和 PostgreSQL 实验 →</a>
      </>}
      {['shop-tool', 'tool-call', 'permissions', 'locking'].includes(step) &&
        <a className="subtle-link" href={chapterURL('advanced', taskId, 'order-state')}>动手试试 · 谁能取消订单？ →</a>}
      {step === 'order-transaction' && <>
        <a className="subtle-link" href={chapterURL('advanced', taskId, 'order-state', 'fault')}>回到实验看一次回滚 →</a>
        <a className="subtle-link" href={guideURL('labs/stack/orderlife/README.md', '', origin, taskId)}>运行 PostgreSQL 实验与排错 →</a>
      </>}
      {group.id === 'agent' && <a className="subtle-link" href={chapterURL('advanced', taskId, 'shop-model')}>把这些概念串成一个文具店助手 →</a>}
      {group.id === 'shop' && <a className="subtle-link" href={guideURL('go/cmd/ai-shop/README.md', '', origin, taskId)}>本机运行、模型配置与排错 →</a>}
      {group.id === 'orders' && <a className="subtle-link" href={guideURL('docs/order-architecture.md', '', origin, taskId)}>架构图与源码阅读顺序 →</a>}
      {group.id === 'orders' && step !== 'order-flow' && <a className="subtle-link" href={chapterURL('advanced', taskId, 'order-flow')}>看 7 次请求回放 →</a>}
      {lesson.demo && <a className="subtle-link" href={guideURL('labs/access/README.md', '', origin, taskId)}>联调工具与排错指南 →</a>}
      {lesson.compare && <a className="subtle-link" href={chapterURL('advanced', taskId, lesson.compare[0])}>{lesson.compare[1]} ⇄</a>}
      {lesson.ref && <a className="subtle-link" href={lesson.ref[1]} target="_blank" rel="noreferrer">{lesson.ref[0]} ↗</a>}
      {task && <a className="subtle-link" href={'#/tasks/' + task[0]}>{task[1]} →</a>}
      <a className="subtle-link" href={chapterURL(lesson.base || group.related[0], taskId)}>回看基础概念 →</a>
    </div>
  </>;
}
