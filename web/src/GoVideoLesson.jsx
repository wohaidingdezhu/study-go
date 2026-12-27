import { useState } from 'react';
import { bookOrigin, chapterURL, chapters, languageSteps } from './backend-book.js';
import { advancedSteps } from './topics/catalog.js';
import { courseURL, courseStep, courseTime, courseStages, courseStage, courseExcerpt } from './go-course.js';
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

export default function GoVideoLesson({ part, taskId, guideURL }) {
  const [position, setPosition] = useState(0);
  const lesson = lessons[part - 1];
  const [, , stage, file] = courseStage(part);
  const go = n => chapterURL('go', taskId, courseStep(n));
  const origin = bookOrigin('go', courseStep(part));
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
      <figcaption>顺着数据读 · 点一步看说明</figcaption>
      <div className="video-flow">
        {[lesson.input, lesson.action, lesson.output].map((value, i) =>
          <button key={i} aria-pressed={i === position} onClick={() => setPosition(i)}>
            <span>{['起点','处理','结果'][i]}</span><strong>{value}</strong>
          </button>)}
      </div>
      <div className="scene-note" aria-live="polite">{notes[position]}</div>
    </figure>
    {part === 1 && <p>第一次看 Go 代码，先读两处。func 后面是这段操作的名字，return 后面是它交回去的结果。双斜杠后面的中文是给人看的注释。</p>}
    <h2>对照项目代码</h2>
    <pre className="go-episode-code"><code>{courseExcerpt(code[file], part)}</code></pre>
    <div className="topic-related">
      <a className="subtle-link book-source" href={guideURL(dir + file + '.go', 'line:// ' + number(part), origin, taskId)}>定位到 {number(part)} 完整源码 ↗</a>
      {part === 28 && <a className="subtle-link" href={guideURL(dir + 'main_test.go', 'line:func TestRemaining(t *testing.T) {', origin, taskId)}>查看真实测试断言 ↗</a>}
      {part < 3 && <a className="subtle-link" href={guideURL(dir+'main.go', 'line:func main() {', origin, taskId)}>程序从 main 开始 ↗</a>}
      {part === 2 && <a className="subtle-link" href="https://go.dev/doc/install" target="_blank" rel="noopener noreferrer">Go 官方安装说明 ↗</a>}
    </div>
    <h2>自己运行一次</h2>
    <p>需要 Go 1.22 或更高版本。在项目根目录打开终端，执行下方命令。只看图解可以跳过这一步。</p>
    <pre><code>{runCommand(part)}</code></pre>
    <p>预期输出含 <code>{lesson.output}</code>。{part === 34 && '第二个程序启动后打开 http://127.0.0.1:8096，问「库存 1」。按 Ctrl+C 停止。'}</p>
    <p className="book-summary"><strong>试着跟做</strong>{lesson.tryIt}</p>
    <a className="subtle-link" href={chapterURL(id, taskId, at)}>项目里接着看 · {relatedName} →</a>
    <div className="actions">
      <a className="subtle-link" href={part > 1 ? go(part - 1) : chapterURL('go', taskId)}>← {part > 1 ? '上一集' : 'Go 入门'}</a>
      <a className="btn primary" href={part < lessons.length ? go(part + 1) : chapterURL('advanced', taskId, 'shop-model')}>{part < lessons.length ? '下一集 · ' + number(part+1) : '做文具店助手'} →</a>
    </div>
    <small>按《8小时带你快速入门Go语言》的公开分集顺序编排。图解、代码与练习由本项目独立编写。</small>
  </article>;
}
