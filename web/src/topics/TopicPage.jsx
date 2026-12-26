import AccessLab from './AccessLab.jsx';
import StockReplay from './StockReplay.jsx';
import { Journey } from '../BookDiagram.jsx';
import { chapterURL } from '../backend-book.js';
import { guideURL } from '../navigation.jsx';
import { groupForStep } from './catalog.js';
import { lessons, diagramFor } from './content.js';

export default function TopicPage({ step, taskId }) {
  const group = groupForStep(step);
  const lesson = lessons[step];
  const index = group.topics.findIndex(([id]) => id === step);
  const [, name, english] = group.topics[index];
  const { source, code, practice, task } = lesson;
  // 根据源码文本定位，行号随注释增减仍能找到。保留来源以便从源码一步回到专题。
  const url = guideURL(source, 'line:' + code[0][0], 'basics-advanced/' + step, taskId);
  return <>
    <h1>{lesson.title}</h1>
    <p><strong>{name}（{english}）</strong> {lesson.meaning}</p>
    <p>{lesson.example}</p>
    <figure className="book-diagram"><Journey diagram={diagramFor(lesson)} /></figure>
    {lesson.demo && <AccessLab key={lesson.demo} step={lesson.demo} />}
    {step === 'mcp' && <StockReplay />}
    <h2>跟着项目读代码</h2>
    {lesson.sourceNote && <p>{lesson.sourceNote}</p>}
    <div className="annotated-code language-lines">
      {code.map(([line, explanation]) => <div key={line}><code>{line}</code><span>{explanation}</span></div>)}
    </div>
    <a className="book-source subtle-link" href={url}>定位到源码 · {source.split('/').at(-1)} ↗</a>
    {lesson.java && <details className="language-run">
      <summary>对照 Java 的权限判断</summary>
      <p>{lesson.java.note}</p>
      <a className="subtle-link" href={guideURL(lesson.java.path, 'line:' + lesson.java.start, 'basics-advanced/' + step, taskId)}>定位到 Java 源码 ↗</a>
      <p>用 JDK 21 在项目根目录运行，依次看到 401、200、403、200。</p>
      <pre><code>java {lesson.java.path}</code></pre>
    </details>}
    <p className="book-summary"><strong>容易混淆的地方</strong>{lesson.boundary}</p>
    {practice && <details className="language-run">
      <summary>在电脑上验证</summary>
      <p>在项目根目录运行。{practice[0]}</p><pre><code>{practice[1]}</code></pre>
      <p>{practice[2]}</p>
    </details>}
    <div className="topic-related">
      {lesson.demo && <a className="subtle-link" href={guideURL('labs/access/README.md', '', 'basics-advanced/' + step, taskId)}>联调工具与排错指南 →</a>}
      {lesson.compare && <a className="subtle-link" href={chapterURL('advanced', taskId, lesson.compare[0])}>{lesson.compare[1]} ⇄</a>}
      {lesson.ref && <a className="subtle-link" href={lesson.ref[1]} target="_blank" rel="noreferrer">{lesson.ref[0]} ↗</a>}
      {task && <a className="subtle-link" href={'#/tasks/' + task[0]}>{task[1]} →</a>}
      <a className="subtle-link" href={chapterURL(lesson.base || group.related[0], taskId)}>回看基础概念 →</a>
    </div>
  </>;
}
