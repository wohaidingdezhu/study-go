import { useEffect, useRef, useState } from 'react';
import { traceSteps } from './go-trace.js';
import { lessonProgram } from './go-program.js';

// 只着色课程里的 Go 词法单元。字符串整体识别，避免把引号里的 // 当成注释。
const tokens =
  /(\/\/.*|"(?:\\.|[^"\\])*"|`[^`]*`|\b(?:package|func|import|var|type|struct|interface|return|if|else|switch|case|default|for|range|break|continue|go|defer|select|chan)\b|\b(?:true|false|nil|\d+)\b|\b\w+(?=\())/g;
function lineTokens(line) {
  return line.split(tokens).map((word, index, parts) => {
    if (index % 2 === 0) return word;
    const type = word.startsWith('//')
      ? 'comment'
      : /^["`]/.test(word)
        ? 'string'
        : /^(true|false|nil|\d+)$/.test(word)
          ? 'literal'
          : parts[index + 1]?.startsWith('(')
            ? 'call'
            : 'keyword';
    return (
      <span key={index} className={'syntax-' + type}>
        {word}
      </span>
    );
  });
}

function Source({ text, other, focusLine }) {
  const compare = other.trimEnd().split('\n');
  const lines = text.trimEnd().split('\n');
  return (
    <pre className="go-source" tabIndex="0" aria-label="带注释的 Go 代码">
      <code>
        {lines.map((line, i) => (
          <span key={i} className={i === focusLine ? 'go-line focused' : line !== compare[i] ? 'go-line edited' : 'go-line'}>
            {lineTokens(line)}
            {i + 1 < lines.length && '\n'}
          </span>
        ))}
      </code>
    </pre>
  );
}

export default function GoCode({ files, lesson, changed, onCaseChange }) {
  const [copied, setCopied] = useState(null);
  const source = useRef(null);
  const program = lessonProgram(files, lesson, changed);
  const other = lessonProgram(files, lesson, !changed);
  const { part, change } = lesson;
  const [selected, select] = useState(null);
  const flow = traceSteps(lesson, program, changed);
  const active = flow[selected];
  const previousVersion = useRef(changed);
  const name = 'lesson' + String(part).padStart(2, '0') + (changed ? '-alt' : '') + '.go';
  // 切换长程序时，只滚动代码框，保留页面上的按钮位置和键盘焦点。
  useEffect(() => {
    const switched = previousVersion.current !== changed;
    previousVersion.current = changed;
    if (!active && !changed && !switched) return;
    const pre = source.current.querySelector('pre');
    const edit = pre.querySelector(active ? '.focused' : '.edited');
    if (!edit) return;
    const top = edit.getBoundingClientRect().top - pre.getBoundingClientRect().top;
    if (top < 0 || top + edit.offsetHeight > pre.clientHeight) {
      pre.scrollTop += top - pre.clientHeight / 3;
    }
  }, [changed, selected]);

  function switchVersion(next) {
    select(null);
    setCopied(null);
    onCaseChange(next);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(program);
      setCopied('已复制');
    } catch {
      // 非安全来源或剪贴板权限受限时，保留手动复制的办法。
      const selection = window.getSelection();
      selection.selectAllChildren(source.current.querySelector('code'));
      setCopied('已选中，请复制');
    }
  }
  return (
    <section className="go-example" aria-label="代码和运行结果">
      <div className="go-switch" role="group" aria-label="选择代码版本">
        <button aria-pressed={!changed} onClick={() => switchVersion(null)}>
          原例
        </button>
        <button aria-pressed={changed} onClick={() => switchVersion('change')}>
          {change.label}
        </button>
      </div>
      <div className="go-editor">
        <div className="go-toolbar">
          <span>
            <b aria-hidden="true">Go</b> {name}
          </span>
          <button onClick={copy} aria-live="polite">
            {copied || '复制代码'}
          </button>
          <a download={name} href={'data:text/plain;charset=utf-8,' + encodeURIComponent(program)}>
            下载 .go
          </a>
        </div>
        <div ref={source}>
          <Source text={program} other={other} focusLine={active?.line} />
        </div>
        <div className="go-flow" role="group" aria-label="点步骤定位代码" aria-live="polite">
          {flow.map(({ label, title, line }, index) => (
            <button key={label} aria-pressed={selected === index} onClick={() => select(selected === index ? null : index)}>
              <span>{label} <small>第 {line + 1} 行</small></span>
              {index === 2 ? <code>{title}</code> : <strong>{title}</strong>}
            </button>
          ))}
        </div>
      </div>
      <div className="go-note" aria-live="polite">
        {active ? <>第 {active.line + 1} 行 · {active.note}</> : <>点图解看对应代码 · 本机运行 <code>go run {name}</code></>}
      </div>
    </section>
  );
}
