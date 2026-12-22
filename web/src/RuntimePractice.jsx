import { useReducer } from 'react';
import { advanceRun, pausedRun, advanceRelease, releaseStart } from './runtime-practice.js';

const eventNames = {
  run_created: '收到任务', tool_requested: '模型要求查手册', tool_completed: '保存工具结果',
  run_completed: '保存最终回答', run_cancelled: '任务已取消',
};

const runActions = {
  paused: [['claim', '让乙现在接手'], ['expire', '等甲的租约到期'], ['cancel', '用户取消任务']],
  expired: [['claim', '乙接手，重新查手册']],
  claimed: [['commit', '乙提交工具结果']],
  saved: [['finish', '乙领取下一步，生成回答']],
  finished: [['late', '让甲恢复并提交旧结果']],
  cancelled: [['late', '让甲恢复并提交旧结果']],
  checked: [],
};

function Controls({ actions, dispatch, onWriteNote }) {
  return <div className="actions">
    {actions.map(([value, label]) =>
      <button type="button" key={value} className="btn" onClick={() => dispatch(value)}>{label}</button>)}
    {!actions.length && <button className="btn primary" onClick={onWriteNote}>去写实验记录</button>}
    <button type="button" className="subtle-link" onClick={() => dispatch('reset')}>从头再试</button>
  </div>;
}

export function RecoveryLab({ onWriteNote }) {
  const [run, dispatch] = useReducer(advanceRun, pausedRun);
  const saved = run.events.includes('tool_completed');
  return <section className="runtime-practice">
    <h3>模拟一次接手 · 谁能保存查询结果？</h3>
    <p>店员问数据库为什么返回 503。两个后台程序甲和乙都能查手册。甲在保存前暂停了。先让乙试着接手，再从头试一次取消。</p>
    <p>这是浏览器模拟。每次领取一步，租约代次就加 1。示例任务 18 已经领过两步，第一步请求查手册，第二步执行查询。</p>
    <div className="practice-readout">
      <strong>任务 18 · 最近领取代次 {run.epoch}</strong>
      <p>模拟查手册 {run.calls} 次 · 数据库保存工具结果 {Number(saved)} 次</p>
      <ol aria-label="数据库已保存的事件">{run.events.map(event =>
        <li key={event}>{eventNames[event]} <code>{event}</code></li>)}</ol>
    </div>
    <p role="status">{run.message}</p>
    <Controls actions={runActions[run.phase]} dispatch={dispatch} onWriteNote={onWriteNote} />
    {run.phase === 'checked' && <p className="feedback">{saved
      ? '查了两次，只保存了一次。如果换成发货通知，接收方还得按同一个业务编号去重。'
      : '取消是第 3 条事件。取消能挡住迟到的提交，已经发出的通知仍需单独处理。'}</p>}
    <details className="course-stage"><summary>对照数据库的提交条件</summary>
      <p>这段条件来自 store.go。四项都成立才能写入。$3 和 $4 分别代表本次提交带来的任务号和代次。</p>
      <pre><code>{"WHERE id=$3 AND lease_epoch=$4\n  AND status='running'\n  AND lease_until>clock_timestamp()"}</code></pre>
      <p>任务号要一致，代次要匹配，任务还在运行，租约也还没过期。哪怕乙还没接手，甲的租约一过期也不能提交。</p>
    </details>
    <details className="course-stage"><summary>复习前再看三个例子 · 重试、翻页和耗时</summary>
      <p><strong>取消后点两次重试。</strong> 在本项目里，原任务保留取消记录。重试从空检查点新建子任务，沿用原问题和原版本。数据库要求来源编号 retry_of 唯一，两个客户端同时重试也只产生一个子任务。它和乙接手同一任务是两种情况。</p>
      <p><strong>翻到下一页。</strong> 只看已取消任务，第一页最后一个编号是 12。继续带上 status=cancelled 和 before=12，按编号倒序读取小于 12 的记录。服务多取一条判断是否还有下页。新出现的 20 要回首页看。</p>
      <p><strong>查任务为什么慢。</strong> 两条运行中的任务，若只有一条租约过期，就只有那一条可以重领。这里的 P95 是成功任务从创建到完成耗时的第 95 百分位，包含排队和等待接手。可以把它理解为大约 95% 的成功任务能在这个时间内完成。</p>
    </details>
  </section>;
}

const sampleLabels = {
  redis_evidence: '查缓存故障手册', queue_evidence: '查通知积压手册',
  no_matching_evidence: '无匹配时如实回答', tool_allowlist: '拦下未授权的工具',
};

function releaseActions(state) {
  if (state.done) return [];
  if (!state.audit.length) return [['regression', '试发缺少权限的候选'], ['v2', '评估并发布 v2']];
  if (state.tasks.length === 1) return [['retry', '沿用甲的键重发'], ['create', '换一个键创建乙']];
  if (state.active === 'v2') return [['stale', '按旧记录回滚（以为当前是 v1）'], ['rollback', '确认当前是 v2，回滚到 v1']];
  return [['bothV1', '预测两项都用 v1'], ['pinned', '预测甲用 v1，乙用 v2']];
}

function Evaluation({ report }) {
  return <details className="course-stage" open={!report.passed}>
    <summary>评估 · {report.release.replace('ops-runbook-', '')} · {report.passed ? '通过' : '未通过'}</summary>
    <p>样本集 <code>{report.dataset}</code></p>
    <ul>{report.cases.map(item => <li key={item.name}>
      {sampleLabels[item.name] ?? item.name} · {item.passed ? '通过' : '未通过'} <code>{item.result}</code>
    </li>)}</ul>
    <p>tool_denied 表示请求被拒。查手册本该放行，被拒就算失败。最后一题故意请求未授权的工具，被拒才算通过。</p>
  </details>;
}

export function ReleaseLab({ onWriteNote }) {
  // 评估结果和引用取自 Go 样本。切换版本、任务排队都只改变本页状态。
  const { incident, evaluations } = __RETRIEVAL_EXAMPLES__;
  const [state, dispatch] = useReducer((current, action) => advanceRelease(current, action, evaluations), releaseStart);
  return <section className="runtime-practice">
    <h3>模拟一次发布 · 让两项任务先排队</h3>
    <p>店员两次都问同一个问题。“{incident.question}”后台程序等回滚后才开始回答。浏览器只模拟发布过程，评估结果和引用取自 Go 实验。</p>
    <div className="practice-readout">
      <strong>默认版本 {state.active} · {state.done ? '执行完成' : '等待执行'}</strong>
      <ul aria-label="任务与创建时的版本">{state.tasks.map(task => {
        const { citations } = incident.versions[task.version === 'v1' ? 0 : 1];
        return <li key={task.name}>任务{task.name} · 接收时保存 {task.version}
          {state.done && <> · 引用 {citations.length} 条<br /><code>{citations.join('、')}</code></>}</li>;
      })}</ul>
      <p>成功变更 {state.audit.length} 次{state.audit.length > 0 && ' · ' + state.audit.join('，')}</p>
    </div>
    <p role="status">{state.message}</p>
    <Controls actions={releaseActions(state)} dispatch={dispatch} onWriteNote={onWriteNote} />
    {state.done && <p className="feedback">乙多引用的 outbox-backlog 是通知队列手册。回滚后，新建且没指定版本的任务才默认使用 v1。</p>}
    {state.report?.passed && <Evaluation key={state.report.release} report={state.report} />}
    {state.rejected && <Evaluation key="rejected" report={state.rejected} />}
  </section>;
}
