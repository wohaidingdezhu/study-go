import { useEffect, useRef, useState } from 'react';
import { bookOrigin, chapterURL, chapters, languageSteps } from './backend-book.js';
import { advancedSteps } from './topics/catalog.js';
import { courseURL, courseStep, courseTime, courseStages, courseStage } from './go-course.js';
import GoCode from './GoCode.jsx';
import { goTopics } from './go-program.js';
import './go-reader.css';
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
const number = (p) => 'P' + courseStep(p).slice(1);

function runCommand(part) {
  if (part === 2) return 'go version\ngo env GOOS GOARCH\n(cd go && go run ./cmd/go-course 2)';
  if (part === 28)
    return "(cd go && go run ./cmd/go-course 28)\n(cd go && go test -count=1 -v ./cmd/go-course -run '^TestRemaining$')";
  if (part === 34)
    return '(cd go && go build -o /tmp/study-go-course ./cmd/go-course)\n/tmp/study-go-course 34\n(cd go && go build -o /tmp/study-ai-shop ./cmd/ai-shop)\n/tmp/study-ai-shop';
  return '(cd go && go run ./cmd/go-course ' + part + ')';
}

// 桌面直接选课，窄屏使用原生下拉框。目录只展开当前单元。
function LessonMenu({ part, go }) {
  const active = useRef(null);
  useEffect(() => {
    active.current?.scrollIntoView({ block: 'nearest' });
  }, [part]);
  return (
    <aside className="go-rail">
      <div className="go-logo">
        <span aria-hidden="true">&gt;_</span>Go 入门
      </div>
      <nav aria-label="Go 课程目录">
        {courseStages.map(([start, end, stage]) => (
          <details key={stage} open={part >= start && part <= end}>
            <summary>
              {stage}
              <small>
                {start}–{end}
              </small>
            </summary>
            {lessons.slice(start - 1, end).map(({ part: n }) => (
              <a
                key={n}
                ref={part === n ? active : undefined}
                href={go(n)}
                aria-current={part === n ? 'page' : undefined}
              >
                <span>{String(n).padStart(2, '0')}</span>
                {goTopics[n - 1][0]}
              </a>
            ))}
          </details>
        ))}
      </nav>
      <a className="go-library" href="#/tasks">
        ← 全部课程
      </a>
    </aside>
  );
}

export default function GoVideoLesson({ part, taskId, guideURL, caseId, onCaseChange, temporary }) {
  const [position, setPosition] = useState(0);
  const lesson = lessons[part - 1];
  const [shopFile, anchor, question, explanation] = shopLinks[part] || [];
  const [, , stage, file] = courseStage(part);
  const go = (n) => chapterURL('go', taskId, courseStep(n));
  const origin = bookOrigin('go', courseStep(part), caseId);
  const changed = caseId === 'change';
  const [id, at] = lesson.related.split(':');
  const relatedName = at
    ? (id === 'go' ? languageSteps : advancedSteps).find((row) => row[0] === at)[1]
    : chapters.find((chapter) => chapter.id === id).title;
  const diagram =
    part === 1
      ? {
          meaning:
            'package main 声明一个可执行程序。启动时，Go 会进入 main 函数，执行花括号里面的代码。双斜杠后面的中文是注释，运行时会跳过。',
          input: '进入 main',
          action: '调用 fmt.Println',
          startNote: '找到 func main()，从左花括号开始往下读。',
          actionNote: 'fmt 是提供打印功能的包，Println 把括号里的文字打印出来，然后换行。',
        }
      : lesson;
  // 切换版本时同步更新图解，避免代码已变而图里仍然显示原例的结果。
  const why = part === 1 ? '双引号里的文字变了，Println 会把新内容原样打印出来。' : lesson.change.why;
  const flow = changed ? [
    ['原输出', lesson.output, '选「原例」时，终端会打印「' + lesson.output + '」。'],
    ['改动', lesson.change.label, why],
    ['新输出', lesson.change.output, '改动后，终端会打印「' + lesson.change.output + '」。'],
  ] : [
    ['起点', diagram.input, diagram.startNote],
    ['处理', diagram.action, diagram.actionNote],
    ['结果', lesson.output, '终端会打印「' + lesson.output + '」。'],
  ];
  const [title, hint] = goTopics[part - 1];
  return (
    <div className="go-desk">
      <LessonMenu part={part} go={go} />
      <main className="go-content">
        <div className="go-mobile-menu">
          <a href="#/tasks">← 全部课程</a>
          <select
            aria-label="Go 视频分集"
            value={part}
            onChange={(event) => {
              location.hash = go(Number(event.target.value));
            }}
          >
            {courseStages.map(([first, last, group]) => (
              <optgroup key={first} label={group}>
                {lessons.slice(first - 1, last).map((row) => (
                  <option key={row.part} value={row.part}>
                    {number(row.part)} · {goTopics[row.part - 1][0]}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="go-topline">
          <span>
            第 {part} / {lessons.length} 课 · {stage}
          </span>
          <a href={courseURL(part)} target="_blank" rel="noopener noreferrer">
            ▷ B 站视频 · {courseTime(lesson.seconds)} ↗
          </a>
        </div>
        <h1>{title}</h1>
        <p className="go-hint">{hint}</p>
        {temporary && <p role="status">浏览器无法保存进度，你可以收藏本页。</p>}
        <GoCode files={code} lesson={lesson} why={why} changed={changed} onCaseChange={onCaseChange} />
        <div className="go-paging">
          {part > 1 ? (
            <a href={go(part - 1)}>← 上一课</a>
          ) : (
            <a href="https://go.dev/doc/install" target="_blank" rel="noopener noreferrer">
              安装 Go ↗
            </a>
          )}
          <a
            className="btn primary"
            href={part < lessons.length ? go(part + 1) : chapterURL('advanced', taskId, 'shop-model')}
          >
            {part < lessons.length ? '下一课 · ' + goTopics[part][0] : '做文具店助手'} →
          </a>
        </div>
        {taskId && (
          <a className="subtle-link" href={'#/tasks/' + taskId}>
            返回原练习 →
          </a>
        )}
        <div className="go-extra book-page">
          <details>
            <summary>图解与原理</summary>
            <p>{diagram.meaning}</p>
            <figure className="book-diagram">
              <figcaption>{changed ? '改动前后' : '原例'} · 点一步看说明</figcaption>
              <div className="video-flow">
                {flow.map(([label, value], i) => (
                  <button key={i} aria-pressed={i === position} onClick={() => setPosition(i)}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </button>
                ))}
              </div>
              <div className="scene-note" aria-live="polite">
                {flow[position][2]}
              </div>
            </figure>
            {!changed && <p>{part === 1 ? '把双引号里的文字换成自己的名字，再运行一次。' : lesson.tryIt}</p>}
            <a className="subtle-link" href={chapterURL(id, taskId, at || (id === 'go' ? 'start' : null))}>
              接着读 · {relatedName} →
            </a>
          </details>
          {part === 3 && (
            <details>
              <summary>变量作用域 · 同名变量改的是哪一个？</summary>
              <VariableScope
                url={guideURL('go/cmd/variable-scope/main.go', 'line:stock := stock - sold', origin, taskId)}
              />
            </details>
          )}
          <details>
            <summary>项目源码与运行方法{shopFile ? ' · AI 助手' : ''}</summary>
            <p>
              上方是可单独运行的示例。这里保留仓库中的完整项目，部分课程在项目里会调用其他文件。页面展示已核对的输出，不在浏览器内编译。
            </p>
            <div className="topic-related">
              <a
                className="subtle-link book-source"
                href={guideURL(dir + file + '.go', 'line:// ' + number(part), origin, taskId)}
              >
                定位到 {number(part)} 原版源码 ↗
              </a>
              {part === 28 && (
                <a
                  className="subtle-link"
                  href={guideURL(dir + 'main_test.go', 'line:func TestRemaining(t *testing.T) {', origin, taskId)}
                >
                  查看真实测试断言 ↗
                </a>
              )}
              {part < 3 && (
                <a className="subtle-link" href={guideURL(dir + 'main.go', 'line:func main() {', origin, taskId)}>
                  程序从 main 开始 ↗
                </a>
              )}
              {part === 2 && (
                <a className="subtle-link" href="https://go.dev/doc/install" target="_blank" rel="noopener noreferrer">
                  Go 官方安装说明 ↗
                </a>
              )}
            </div>
            {shopFile && (
              <aside className="go-project">
                <strong>文具店助手 · {question}</strong>
                <p>{explanation}</p>
                <a
                  className="subtle-link"
                  href={guideURL('go/cmd/ai-shop/' + shopFile, 'line:' + anchor, origin, taskId)}
                >
                  在 AI 助手里看这句 ↗
                </a>
              </aside>
            )}
            <h2>在电脑上运行原例</h2>
            <p>需要 Go 1.22 或更高版本。在项目根目录打开终端，执行下方命令。只看图解可以跳过这一步。</p>
            <pre>
              <code>{runCommand(part)}</code>
            </pre>
            <p>
              预期输出含 <code>{lesson.output}</code>。
              {part === 34 && '第二个程序启动后打开 http://127.0.0.1:8096，问「库存 1」。按 Ctrl+C 停止。'}
            </p>
            {part === 33 && <p>第 33 集会先输出一行请求日志。看其中的 path 和 status，再读最后一行查询结果。</p>}
            <details className="language-run">
              <summary>怎样运行改动后的代码？</summary>
              <p>
                已安装 Go 和 Node.js 18
                或更新版本时，可以在项目根目录运行下面的命令。它会临时替换项目里对应的片段来编译，保留你原来的文件。
              </p>
              <pre>
                <code>node web/check-go-variants.mjs {part}</code>
              </pre>
              <p>
                运行结果应为 <code>{lesson.change.output}</code>。
              </p>
            </details>
          </details>
        </div>
        <footer className="go-bottom">
          <a href={chapterURL('go', taskId, 'start')}>Go 与 Java 对照</a>
          <a href={chapterURL('overview', taskId)}>后端基础</a>
          <a href="#/concepts/glossary">名词解释</a>
          <a href={chapterURL('advanced', taskId, 'model-call')}>AI Agent 入门</a>
        </footer>
      </main>
    </div>
  );
}
