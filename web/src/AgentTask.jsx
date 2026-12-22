import AgentCallLesson from './AgentCallLesson.jsx';
import AgentDiagnosis from './AgentDiagnosis.jsx';
import AgentAdapterLesson, { adapterLessons } from './AgentAdapterLesson.jsx';
import AgentModelBaseline from './AgentModelBaseline.jsx';
import AgentRetrievalLesson, { ContextBudgetExercise } from './AgentRetrievalLesson.jsx';
import { RecoveryLab, ReleaseLab } from './RuntimePractice.jsx';
import PrinterLab from './PrinterLab.jsx';
import AgentStockLesson from './AgentStockLesson.jsx';
import AgentEvidenceLesson from './AgentEvidenceLesson.jsx';
import { AgentConceptLesson, AgentFirstLesson, dailyConcepts } from './AgentLearning.jsx';

// 笔记跟任务编号绑定。这里提供回忆线索，保存与复习仍由外层课程页处理。
export const agentNoteHints = {
  'agent-loop': '模型请求了 __。工具返回 __，助手据此 __。手册没有资料时，我会 __。',
  'agent-context': '同一个故障问题，v2 多返回了 __。v1 在 __ 时已经少了它。换成烤面包，两次结果都是 __，因为 __。',
  'agent-evaluation': '我会这样答店员：__。手册支持 __。关于 __，还缺 __。',
  'agent-stock-tool': '我改了 __。库存 2 的依据是 __，库存 999 返回 __。我又测了 __，结果是 __。',
  'agent-runbook-edit': '我的关键词是 __。添加前查全名得到 __ 条，添加后引用 __。简称 __，收银打印机和烤面包 __。验证方式（网页或本机）是 __。',
  'agent-runtime': '我用 __ 验证。任务 __ 接手前后代次从 __ 到 __。查了 __ 次，保存 __ 次。取消后最后一条事件是 __，旧提交被拒是因为 __。',
  'agent-release': '候选在样本 __ 失败。默认版本从 __ 切到 __ 再回滚。回滚后任务甲用 __，任务乙用 __，我从 __ 看出来。',
  'agent-tool-policy': '被拒时调用 __ 次，工具报错时调用 __ 次。我从 __ 确认。',
  'agent-context-lab': '我保留了 __ 和 __，舍弃 __ 会让助手漏掉 __。',
  'agent-model-baseline': '工具 __ 收到 __。故障问题返回 __，引用 __。无关问题返回 __。超时时我会记录 __。',
  'agent-http-request': '第一次请求模型后 __，执行器做了 __。第二次多了 __，最终引用 __。',
  'agent-http-results': '查到零条时有 __ 条查询记录。漏传后请求了 __ 轮，结束原因是 __。补回后 __。',
  'agent-http-failures': 'busy 的 HTTP 状态和错误是 __。conflict 的是 __。我从 __ 判断工具有没有运行。',
  'agent-http-check': '我增加的断言检查 __，第一次失败的是 __，修复后 __。还需要覆盖 __。',
  'agent-diagnosis': '我起初认为 __。看到 __ 发生了 __ 次后，我判断 __。下一步我会检查 __。',
  'agent-call-id': '先回来的是 __，它属于 __。如果直接按顺序交回，会 __。我从 __ 区分零条资料和没有结果。',
  'agent-http-timeout': 'late 收到了 __，stalled 收到了 __。busy 的状态码是 __。我从 __ 确认工具有没有执行。',
  'agent-http-decode': '两次都收到 HTTP __。第一次在 __ 失败，证据是 __。第二次在 __ 失败，我会检查 __。',
};

// 课程组件只负责教学交互。guideURL 已经带上来源任务，查完讲义可以回到同一课。
export default function AgentTask({ task, guideURL, guideLinks, guideHeading, onWriteNote }) {
  const { id, practice } = task;
  const adapter = adapterLessons[id];
  if (adapter) {
    return <AgentAdapterLesson lesson={adapter} guide={guideURL(adapter.guide ?? 'docs/agent-http-lab.md', guideHeading(adapter.heading))} />;
  }
  const concept = dailyConcepts.find(section => section.drill.task === id);
  if (concept) return <AgentConceptLesson section={concept} guideURL={guideURL} guideLinks={guideLinks}>
    {id === 'agent-runtime' && <RecoveryLab onWriteNote={onWriteNote} />}
    {id === 'agent-release' && <ReleaseLab onWriteNote={onWriteNote} />}
    {id === 'agent-runbook-edit' && <PrinterLab onWriteNote={onWriteNote} />}
  </AgentConceptLesson>;

  switch (id) {
    case 'agent-loop':
      return <>
        <AgentFirstLesson onWriteNote={onWriteNote} />
        <details className="panel course-stage"><summary>选学：用 Go 复现工具调用</summary><p>{practice}</p>{guideLinks}</details>
      </>;
    case 'agent-context':
    case 'agent-evaluation': {
      const context = id === 'agent-context';
      return <>
        {context ? <AgentRetrievalLesson /> : <AgentEvidenceLesson guideURL={guideURL} />}
        <details className="panel course-stage">
          <summary>选学：{context ? '进一步看上下文和记忆' : '进一步看工具权限'}</summary>
          <p>{practice}</p>{guideLinks}
          <div className="actions">
            <a className="btn" href={context ? '#/tasks/agent-context-lab' : '#/tasks/agent-tool-policy'}>打开选学练习 →</a>
            <ReplayLink />
          </div>
        </details>
      </>;
    }
    case 'agent-stock-tool':
      return <AgentStockLesson guideLinks={guideLinks} />;
    case 'agent-context-lab':
      return <><ContextBudgetExercise /><section className="panel"><h2>回到项目核对</h2><p>{practice}</p>{guideLinks}</section></>;
    case 'agent-model-baseline':
      return <AgentModelBaseline guideURL={guideURL} />;
    case 'agent-diagnosis':
      return <AgentDiagnosis guide={guideURL('docs/agent-diagnosis.md')} onWriteNote={onWriteNote} />;
    case 'agent-call-id':
      return <AgentCallLesson guideLinks={guideLinks} onWriteNote={onWriteNote} />;
    case 'agent-tool-policy':
      return <section className="panel"><h2>用本机 Go 数一数调用次数</h2><p>{practice}</p>
        <p>在项目根目录运行。先预测“没有权限”和“工具已经运行但报错”各调用了几次，再看每行输出的 calls。计数器就在下面链接的测试函数中。</p>
        <pre><code>{"(cd labs/stack && go test -count=1 -v ./agentruntime -run '^TestToolBoundary$')"}</code></pre>
        {guideLinks}<ReplayLink />
      </section>;
    default:
      return <section className="panel"><h2>本课练习</h2><p>{practice}</p>{guideLinks}</section>;
  }
}

function ReplayLink() {
  return <a className="subtle-link" href="#/agent" target="_blank" rel="noopener">
    {__PAGES__ ? '打开固定样本回放' : '打开本机 Agent 实验'}（新标签页）
  </a>;
}
