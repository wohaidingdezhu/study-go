import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';

export default function AgentModelBaseline({ guideURL }) {
  const [scenario, setScenario] = useState('incident');
  const sample = __RETRIEVAL_EXAMPLES__[scenario];
  // 固定 v1 再换问题，才能把差异归因于输入。工具证据与最终引用取自不同的运行事件。
  const run = sample.versions[0];
  return <section className="panel lesson-panel"><h2>给未来的模型留两道验收题</h2>
    <p>以后接入模型 API，要能回答“换了模型，原来会做的事还会吗？”今天先用固定规则执行器留下两份对照结果。浏览器里就能练，无需密钥。</p>
    <div className="concept-options" role="group" aria-label="选择验收输入">
      <button className="btn" aria-pressed={scenario === 'incident'} onClick={() => setScenario('incident')}>问跨组件故障</button>
      <button className="btn" aria-pressed={scenario === 'unmatched'} onClick={() => setScenario('unmatched')}>问烤面包</button>
    </div>
    <div className="product-reply" aria-live="polite">
      <p>查手册工具 <code>retrieve_runbook</code> 收到的问题是「{sample.question}」</p>
      <strong>工具返回 {run.evidence.length} 条资料</strong>
      {run.evidence.map(item => <p key={item.id}><code>{item.id}</code> · {item.text}</p>)}
      <p>最终回答引用的编号：{run.citations.join('、') || '空列表'}</p>
    </div>
    <ConceptQuestion title="换成模型 API 后怎样处理？" lesson={{
      question: '一次请求已成功查完手册，结果是零条。另一次请求在查完之前就超时了。能给两次都记上“手册没有匹配条目”吗？',
      choices: ['可以，两次都没拿到资料', '只有完成查询的那次能确定零条'],
      correct: '只有完成查询的那次能确定零条',
      hint: '哪一次真正拿到了工具结果？',
      answer: '零条是成功查询的结果。超时说明这次没有得到完整结果，应结束本次尝试并记录超时原因。下次判断能否重试时，还要看剩余时间与工具是否会改变外部状态。',
    }} />
    <details className="course-stage"><summary>用本机 Go 复现当前样例</summary>
      <p>在项目根目录运行。先看 tool_requested 里的工具名和参数，再找 tool_completed 的资料、answer 里的引用。切换上方问题会更新命令。</p>
      <pre><code>{`(cd labs/stack && go run ./cmd/agent-runtime trace ops-runbook-v1 '${sample.question}')`}</code></pre>
    </details>
    <p>接真实模型时，一轮里可能有多个工具调用。把每份结果连同对应的调用标识交回模型，下一轮才能分清哪份资料回答哪个请求。</p>
    <a href={guideURL('docs/agent-app-roadmap.md', '真实模型接入的验收单')}>查看模型接入验收单 →</a>
  </section>;
}
