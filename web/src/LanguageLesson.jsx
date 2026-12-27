import { useState } from 'react';
import { languageLessons } from './language-lessons.js';
import { bookOrigin, languageNames, chapterURL } from './backend-book.js';
import { guideURL } from './navigation.jsx';

// 终端练习只依赖语言本身。最后一步才切换到真正的 HTTP 服务，避免把两个数据源混在一起。
const projects = {
  go: {
    file: 'go/cmd/first-stock/main.go', server: 'go/order/http.go',
    command: '(cd go && go run ./cmd/first-stock)', serve: '(cd go && go run ./cmd/orders)',
    tools: 'Go 1.22 或更高版本', port: 8080,
  },
  java: {
    file: 'java/src/main/java/study/FirstStock.java', server: 'java/src/main/java/study/OrderServer.java',
    command: 'java java/src/main/java/study/FirstStock.java',
    serve: 'mvn -q -f java/pom.xml compile exec:java -Dexec.mainClass=study.OrderServer',
    tools: 'JDK 21', port: 8081,
  },
};

function Trace({ scenes }) {
  const [index, setIndex] = useState(0);
  const [, input, action, result, detail] = scenes[index];
  return <figure className="book-diagram">
    <figcaption>跟着数据走一遍</figcaption>
    <div className="scene-steps" role="group" aria-label="切换图解情境">
      {scenes.map(([label], i) => <button key={label} aria-pressed={i === index} onClick={() => setIndex(i)}>{label}</button>)}
    </div>
    <div aria-live="polite">
      <ol className="language-flow">{[input, action, result].map((value, i) =>
        <li key={i}><span>{['起点', '处理', '结果'][i]}</span><strong>{value}</strong></li>)}</ol>
      <div className="scene-note">{detail}</div>
    </div>
  </figure>;
}

export default function LanguageLesson({ language, step, taskId }) {
  const lesson = languageLessons[step];
  const project = projects[language];
  const http = step === 'http';
  const path = http ? project.server : project.file;
  const sourceURL = guideURL(path, '', bookOrigin(language, step), taskId);
  return <>
    <h1>{lesson.title}</h1>
    <p>{lesson.intro}</p>
    <Trace scenes={lesson.scenes} />
    <h2>{languageNames[language]} · 逐行读源码</h2>
    <div className="annotated-code language-lines">
      {lesson[language].map(([code, note]) => <div key={code}><code>{code}</code><span>{note}</span></div>)}
    </div>
    <p className="book-summary">{lesson.note}</p>
    <details className="language-run" key={language}>
      <summary>在电脑上运行这个{http ? '服务' : '程序'}</summary>
      <p>上面的图按示例演示执行过程。想亲自运行，请准备{project.tools}{http && language === 'java' && ' 和 Maven'}，在项目根目录打开终端，执行下面的命令。</p>
      <pre><code>{http ? project.serve : project.command}</code></pre>
      {http ? <p>保持服务运行，在这台电脑的浏览器里打开 <code>http://127.0.0.1:{project.port}/products/1</code>。首次启动应看到 Notebook 和库存 5。把末尾换成 999 观察未找到的回复。按 Ctrl+C 停止服务。</p>
        : <><p>命令运行的是第 2～8 步合在一起的完整程序。最后四行展示四次查询。</p>
          <pre><code>{'1 笔记本，库存 5\n2 铅笔，库存 0\n999 没有这件商品\nabc 编号格式不对'}</code></pre>
          <p>找不到文件时，检查终端所在文件夹里是否同时有 go 和 java 两个目录。提示命令不存在时，先用 <code>{language === 'java' ? 'java --version' : 'go version'}</code> 检查环境。</p></>}
    </details>
    <a className="subtle-link book-source" href={sourceURL}>看完整源码 · {path.split('/').at(-1)} ↗</a>
    {http && <p><a className="subtle-link" href={chapterURL('sql-start', taskId)}>继续看数据库怎样查库存 →</a></p>}
  </>;
}
