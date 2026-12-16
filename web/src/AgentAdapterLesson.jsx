import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';
import samples from './adapter-samples.json';

// 同一个本机适配器贯穿多节课。这里配置每节课观察的字段和问题。
export const adapterLessons = {
  'agent-http-decode': {
    guide: 'docs/agent-reply.md',
    heading: '收到回复后，先检查哪一层？',
    intro: 'JSON 是程序交换数据的文本格式。适配器把它读成 Go 里的数据，这一步叫解码。执行器再判断应该查手册还是直接回答。本课约定每轮只发一份 JSON 对象。',
    examples: { extra: '两份对象连在一起', typo: '字段拼错', conflict: '一份对象有两个指令', ok: '正常查询' },
    command: ['extra', 'typo', 'conflict', 'ok'].map(id => 'go run ./cmd/agent-adapter-lab ' + id).join('\n'),
    question: '第一份对象要求查手册，后面紧跟着第二份对象。读完第一份就可以查吗？',
    choices: ['先查，后面的内容可以忽略', '先检查整份回复，再决定能否执行'],
    correct: '先检查整份回复，再决定能否执行',
    hint: '读到第一个完整对象，只能说明开头能读懂。回想一轮允许几份对象。',
    answer: '两份对象违反了本课协议。适配器拒绝整份回复，执行器不会收到第一份工具请求。',
    // 课堂示意只展示形状。真实运行记录只保存错误类别，不保存解析失败的原文。
    fragments: {
      extra: '{"call":{"name":"retrieve_runbook","query":"Redis"}}\n{"answer":{"text":"已完成"}}',
      typo: '{"call":{"name":"retrieve_runbook","qurey":"Redis"}}',
      conflict: '{"call":{"name":"retrieve_runbook","query":"Redis"},\n "answer":{"text":"已查完手册"}}',
      ok: '{"call":{"name":"retrieve_runbook","query":"Redis"}}',
    },
  },
  'agent-http-request': {
    examples: { ok: '正常查询', empty: '无匹配' },
    heading: '模型请求经过了哪些步骤？',
    intro: '适配器负责在两种格式之间翻译。它把 Go 中的问题和工具结果写成 JSON 发给本机模拟服务，再把回复交给执行器。每次请求和回复合称一轮。',
    command: 'go run ./cmd/agent-adapter-lab ok',
    question: '店员只问了一次缓存故障。助手提出查手册的请求，再根据手册作答。要问模型几次？',
    choices: ['一次，工具自己组织最终回答', '两次，第二次要读工具结果'],
    correct: '两次，第二次要读工具结果',
    hint: '查手册的 Go 函数只返回资料，谁来决定怎样回答店员？',
    answer: '第一轮模型提出工具请求。执行器调用本地工具后，第二轮模型看到了结果，才给出回答。一次查手册对应两轮模型请求。',
  },
  'agent-http-results': {
    examples: { empty: '已回填零条结果', missing: '漏传查询记录' },
    heading: '查过却没找到，怎样告诉模型？',
    intro: 'results 是已经完成的工具调用记录。每条记录中的 evidence 保存找到的资料。先对照这两层，再按讲义暂时去掉一行 Go 代码，观察漏传结果时程序如何停下。',
    command: 'go run ./cmd/agent-adapter-lab empty',
    question: '问“如何烤面包”后手册没有匹配项，第二轮应该带回什么？',
    choices: ['一条查找记录，里面有零条证据', '省略这次查找记录'],
    correct: '一条查找记录，里面有零条证据',
    hint: '如果看不到查找记录，固定规则模型会以为已经查过了吗？',
    answer: '即使一条资料都没找到，模型也需要知道工具已查完。漏传记录会让本例重新请求工具，直到耗尽步骤预算。',
  },
  'agent-http-failures': {
    examples: { busy: '服务暂不可用', conflict: '决策冲突' },
    heading: '收到 200，为什么还是失败了？',
    intro: 'HTTP 状态码描述这次请求的处理结果。执行器还要检查回复是否符合决策规则。本例每轮只能请求一次工具或给出最终回答。',
    command: 'go run ./cmd/agent-adapter-lab busy\ngo run ./cmd/agent-adapter-lab conflict',
    question: '接口返回 200，回复同时包含 call 和 answer。执行器下一步怎么做？',
    choices: ['先执行工具再看答案', '拒绝这份冲突的决策'],
    correct: '拒绝这份冲突的决策',
    hint: '如果已经要结束任务，为什么同一步又要求继续查资料？',
    answer: '执行器在调用工具之前就发现冲突，记录 invalid_model_decision。另一个 503 场景在 HTTP 适配器处就已失败。',
  },
  'agent-http-check': {
    examples: { ok: '正常查询', empty: '无匹配', busy: '服务暂不可用', conflict: '决策冲突' },
    heading: '改过代码，怎样知道助手还可靠？',
    intro: '回归测试会重新运行已知场景，检查修改有没有破坏原有行为。先完成下面的判断，再运行四个用例。按讲义自己增加一条断言，故意写错一次，读懂报错后修复。',
    testOnly: true,
    command: "go test -count=1 -v ./cmd/agent-adapter-lab -run '^TestShopAdapter$'",
    question: '有个程序跳过工具，直接回答“没有匹配的条目”。只检查最终引用为空，能发现这个问题吗？',
    choices: ['能，空引用已足够', '还得检查第二轮是否收到查询记录'],
    correct: '还得检查第二轮是否收到查询记录',
    hint: '从未查询与查询完成但没有匹配，两者都可能有多少条引用？',
    answer: '要核对工具是否执行、结果是否传回，并检查最终回答。只看引用数量会漏掉跳过查询的错误。',
  },
};

// 样例与学员粘贴的输出使用同一份解析逻辑。只渲染已校验的字段。
function pastedReport(raw) {
  if (!raw.trim()) return null;
  let report;
  try {
    report = JSON.parse(raw);
  } catch {
    return <p role="status">请从第一行左花括号复制到最后一个右花括号。每次只放一份 JSON，去掉终端命令和提示符。</p>;
  }
  return <Report report={report} />;
}

function Report({ report }) {
  const { exchanges, run } = report ?? {};
  const valid = Array.isArray(exchanges) && exchanges.length > 0 &&
    exchanges.every(round => Number.isInteger(round?.status) && typeof round.request?.question === 'string' &&
      (round.request.results === null || (Array.isArray(round.request.results) &&
        round.request.results.every(result => Array.isArray(result?.evidence))))) &&
    ['succeeded', 'failed'].includes(run?.status) &&
    (run.status === 'failed' ? typeof run.error === 'string' : Array.isArray(run.answer?.citations) && run.answer.citations.every(id => typeof id === 'string'));
  if (!valid) return <p role="status">没有读到本课的请求记录。请粘贴 agent-adapter-lab 的完整输出。</p>;
  return <div className="product-reply" aria-live="polite">
    <strong>共 {exchanges.length} 轮模型请求</strong>
    <p>{exchanges[0].request.question}</p>
    <ol>{exchanges.map(({ request, status, reply, decode_error: error }, index) => <li key={index}>
      HTTP {status} · {request.results?.length ? request.results.map(result =>
        '收到一次工具结果，含 ' + result.evidence.length + ' 条证据').join('。') : '还没收到工具结果'}
      <br />{status !== 200 ? '接口返回错误' :
        error === 'extra_content' ? '适配器拒绝了多余内容（extra_content）。第一份对象后面还有内容。' :
        error === 'invalid_reply' ? '适配器读不懂回复（invalid_reply）。检查 JSON 格式、字段拼写和类型。' :
        reply?.call && reply?.answer ? '同时要求查工具和作答，执行器拒绝了这份决策' :
        reply?.call ? '提出工具请求' : reply?.answer ? '给出回答' : '没有可用决策'}
    </li>)}</ol>
    {run.error === 'step_budget_exceeded' && <p>检查每轮的 results。若每次都为空，先确认 buildInput 有没有传入 state.Observations。</p>}
    <p>{run.status === 'failed' ? '任务失败，原因是 ' + run.error : '任务完成，引用 ' + (run.answer.citations.join('、') || '0 条')}</p>
  </div>;
}

export default function AgentAdapterLesson({ lesson, guide }) {
  const [raw, setRaw] = useState('');
  const [example, setExample] = useState('');
  return <section className="panel lesson-panel">
    <h2>{lesson.heading}</h2><p>{lesson.intro}</p>
    <ConceptQuestion lesson={lesson} title="先猜，再验证" />
    <h3>先在浏览器对照实验结果</h3>
    <p>选择一次已录制的本机运行，看看模型每一轮收到了什么。</p>
    <div className="concept-options">{Object.entries(lesson.examples).map(([key, label]) =>
      <button key={key} className="btn" aria-pressed={example === key} onClick={() => setExample(key)}>{label}</button>)}</div>
    {example && <>
      {lesson.fragments && <><h3>第一轮回复示意</h3><pre><code>{lesson.fragments[example]}</code></pre>
        {example === 'typo' && <p>查手册的参数名是 <code>query</code>。对照上面这行，找出写反的两个字母。</p>}</>}
      <Report report={samples[example]} />
      <details className="course-stage"><summary>对照原始 JSON</summary><pre><code>{JSON.stringify(samples[example], null, 2)}</code></pre></details>
    </>}
    <h3>在本机运行</h3>
    <p>需要 Go 1.26+。在项目顶层打开新终端。程序会在本机临时启动模拟接口，退出时自动关闭。</p>
    <pre><code>{'cd labs/stack\n' + lesson.command}</code></pre>
    <a href={guide}>打开本日操作步骤和代码讲解 →</a>
    {!lesson.testOnly && <details className="course-stage">
      <summary>看不懂终端输出？按轮查看 JSON</summary>
      <label htmlFor="adapter-result">在这里粘贴一次运行结果，仅在当前页面解析</label>
      <textarea id="adapter-result" rows="4" value={raw} maxLength={50000} onChange={event => setRaw(event.target.value)} />
      {pastedReport(raw)}
    </details>}
  </section>;
}
