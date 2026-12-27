import { useEffect, useRef, useState } from 'react';
import { bookOrigin, chapterURL, chapters, languageSteps } from './backend-book.js';
import { advancedSteps } from './topics/catalog.js';
import { courseURL, courseStep, courseTime, courseStages, courseStage, courseChange } from './go-course.js';
import VariableScope from './VariableScope.jsx';
import { shopLinks } from './go-project-links.js';
import lessons from '../../contracts/go-course.json';
import basics from '../../go/cmd/go-course/basics.go';
import types from '../../go/cmd/go-course/types.go';
import concurrent from '../../go/cmd/go-course/concurrent.go';
import files from '../../go/cmd/go-course/files.go';
import advanced from '../../go/cmd/go-course/advanced.go';

const code = { basics, types, concurrent, files, advanced };
const dir = 'go/cmd/go-course/';
const number = p => 'P' + courseStep(p).slice(1);

function runCommand(part) {
  if (part === 2) return 'go version\ngo env GOOS GOARCH\n(cd go && go run ./cmd/go-course 2)';
  if (part === 28) return "(cd go && go run ./cmd/go-course 28)\n(cd go && go test -count=1 -v ./cmd/go-course -run '^TestRemaining$')";
  if (part === 34) return '(cd go && go build -o /tmp/study-go-course ./cmd/go-course)\n/tmp/study-go-course 34\n(cd go && go build -o /tmp/study-ai-shop ./cmd/ai-shop)\n/tmp/study-ai-shop';
  return '(cd go && go run ./cmd/go-course ' + part + ')';
}

function CodeComparison({ lesson, source, changed, onCaseChange }) {
  const { change } = lesson;
  const { prefix, suffix } = courseChange(source, lesson);
  const panel = useRef(null);
  // 带改动的分享链接和从源码返回时直接看到对照。页内切换保留当前滚动位置。
  const openAtChange = useRef(changed);
  useEffect(() => {
    if (openAtChange.current) panel.current?.scrollIntoView();
  }, []);
  const selected = changed ? change.after : change.before;
  const output = changed ? change.output : lesson.output;
  return <>
    <section ref={panel} className="go-compare" aria-label="对照两种写法">
      <h2>改一处，看结果</h2>
      <div className="go-switch" role="group" aria-label="选择代码版本">
        <button type="button" aria-pressed={!changed} onClick={() => onCaseChange(null)}>原例</button>
        <button type="button" aria-pressed={changed} onClick={() => onCaseChange('change')}>{change.label}</button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <pre><code>{selected}</code></pre>
        <div className="go-output"><span>输出</span><code>{output}</code></div>
        <p>{changed ? change.why : '点右边的按钮，观察这段代码和输出一起发生了什么变化。'}</p>
      </div>
      <small>两种结果都已用 Go 运行核对。切换只预览，不修改本机文件。</small>
    </section>
    <h2>{changed ? '改动后' : '原例'} · 对照上下文</h2>
    <pre className="go-episode-code"><code>{prefix}<mark>{selected}</mark>{suffix}</code></pre>
  </>;
}

export default function GoVideoLesson({ part, taskId, guideURL, caseId, onCaseChange }) {
  const [position, setPosition] = useState(0);
  const lesson = lessons[part - 1];
  const [shopFile, anchor, question, explanation] = shopLinks[part] || [];
  const [, , stage, file] = courseStage(part);
  const go = n => chapterURL('go', taskId, courseStep(n));
  const origin = bookOrigin('go', courseStep(part), caseId);
  const changed = caseId === 'change';
  const [id, at] = lesson.related.split(':');
  const relatedName = at ? (id === 'go' ? languageSteps : advancedSteps).find(row => row[0] === at)[1]
    : chapters.find(chapter => chapter.id === id).title;
  const notes = [lesson.startNote, lesson.actionNote, '终端会打印「' + lesson.output + '」。这里展示已核对的预期结果，下面有本机运行命令。'];
  return <article className="panel book-page video-course">
    <div className="reader-heading">
      <strong>Go 跟学 · {part} / {lessons.length}</strong>
      <a className="subtle-link" href={chapterURL('go', taskId)}>回 Go 入门 →</a>
    </div>
    <label className="chapter-picker">
      <select aria-label="Go 视频分集" value={part} onChange={event => { location.hash = go(Number(event.target.value)); }}>
        {courseStages.map(([first, last, group]) => <optgroup key={first} label={group}>
          {lessons.slice(first - 1, last).map(row => <option key={row.part} value={row.part}>{number(row.part)} · {row.title}</option>)}
        </optgroup>)}
      </select>
    </label>
    <h1>{lesson.title}</h1>
    <div className="video-source">
      <span>枫枫讲Go语言 · {stage} · {courseTime(lesson.seconds)}</span>
      <a className="btn" href={courseURL(part)} target="_blank" rel="noopener noreferrer">看 B 站第 {part} 集 ↗</a>
    </div>
    <p>{lesson.meaning}</p>
    <figure className="book-diagram">
      <figcaption>原例 · 点一步看说明</figcaption>
      <div className="video-flow">
        {[lesson.input, lesson.action, lesson.output].map((value, i) =>
          <button key={i} aria-pressed={i === position} onClick={() => setPosition(i)}>
            <span>{['起点','处理','结果'][i]}</span><strong>{value}</strong>
          </button>)}
      </div>
      <div className="scene-note" aria-live="polite">{notes[position]}</div>
    </figure>
    {part === 1 && <p>第一次看 Go 代码，先读两处。func 后面是这段操作的名字，return 后面是它交回去的结果。双斜杠后面的中文是给人看的注释。</p>}
    <CodeComparison lesson={lesson} source={code[file]} changed={changed} onCaseChange={onCaseChange} />
    <div className="topic-related">
      <a className="subtle-link book-source" href={guideURL(dir + file + '.go', 'line:// ' + number(part), origin, taskId)}>定位到 {number(part)} 原版源码 ↗</a>
      {part === 28 && <a className="subtle-link" href={guideURL(dir + 'main_test.go', 'line:func TestRemaining(t *testing.T) {', origin, taskId)}>查看真实测试断言 ↗</a>}
      {part < 3 && <a className="subtle-link" href={guideURL(dir+'main.go', 'line:func main() {', origin, taskId)}>程序从 main 开始 ↗</a>}
      {part === 2 && <a className="subtle-link" href="https://go.dev/doc/install" target="_blank" rel="noopener noreferrer">Go 官方安装说明 ↗</a>}
    </div>
    {part === 3 && <VariableScope url={guideURL('go/cmd/variable-scope/main.go', 'line:stock := stock - sold', origin, taskId)} />}
    {shopFile && <aside className="go-project">
      <strong>文具店助手 · {question}</strong>
      <p>{explanation}</p>
      <a className="subtle-link" href={guideURL('go/cmd/ai-shop/' + shopFile, 'line:' + anchor, origin, taskId)}>
        在 AI 助手里看这句 ↗
      </a>
    </aside>}
    <h2>在电脑上运行原例</h2>
    <p>需要 Go 1.22 或更高版本。在项目根目录打开终端，执行下方命令。只看图解可以跳过这一步。</p>
    <pre><code>{runCommand(part)}</code></pre>
    <p>预期输出含 <code>{lesson.output}</code>。{part === 34 && '第二个程序启动后打开 http://127.0.0.1:8096，问「库存 1」。按 Ctrl+C 停止。'}</p>
    {part === 33 && <p>第 33 集会先输出一行请求日志。看其中的 path 和 status，再读最后一行查询结果。</p>}
    <details className="language-run">
      <summary>怎样运行改动后的代码？</summary>
      <p>已安装 Go 和 Node.js 18 或更新版本时，可以在项目根目录运行下面的命令。它会临时替换高亮片段来编译，保留你原来的文件。</p>
      <pre><code>node web/check-go-variants.mjs {part}</code></pre>
      <p>运行结果应为 <code>{lesson.change.output}</code>。</p>
    </details>
    <p className="book-summary"><strong>试着跟做</strong>{lesson.tryIt}</p>
    <a className="subtle-link" href={chapterURL(id, taskId, at)}>项目里接着看 · {relatedName} →</a>
    <div className="actions">
      <a className="subtle-link" href={part > 1 ? go(part - 1) : chapterURL('go', taskId)}>← {part > 1 ? '上一集' : 'Go 入门'}</a>
      <a className="btn primary" href={part < lessons.length ? go(part + 1) : chapterURL('advanced', taskId, 'shop-model')}>{part < lessons.length ? '下一集 · ' + number(part+1) : '做文具店助手'} →</a>
    </div>
    <small>按《8小时带你快速入门Go语言》的公开分集顺序编排。图解、代码与练习由本项目独立编写。</small>
  </article>;
}
