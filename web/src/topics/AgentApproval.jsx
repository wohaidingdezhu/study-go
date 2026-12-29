import { approvalActions as actions, maxActions } from '../order-life.js';
import { useOrderReplay } from './useOrderReplay.js';

const decisions = { waiting: '等本人确认', approved: '已同意', declined: '已拒绝' };
const orders = { pending: '待付款', paid: '已付款', cancelled: '已取消' };

// 左边读用户决定，右边读实际写入结果。不能仅凭 decision=approved 生成成功回复。
function feedback({ result, action, decision, status }) {
  if (!action) return ['先试「本人确认取消」', '提议 7 已保存，订单还在等付款。也可以先付款再确认，比较两次结果。', '是否取消订单 1？本次会放回 2 本笔记本。'];
  if (action === 'stranger') return ['别人的确认无效', '模拟当前用户是小周（202），提议属于小林（101）。数据库没有更新任何行。上方是教学观察窗，不能把订单详情发给小周。', '这次请求没有执行，请核对账号和提议。'];
  if (result === 'ignored') return ['这条提议已经处理过', '条件要求提议仍在等待确认。再次点击匹配到 0 行，原来的决定和库存都保留。', '本次没有重复执行，请查看原处理结果。'];
  if (result === 'rollback') return ['回补失败，三张表一起恢复', '临时货架最多放 4 本，写入 5 本失败。回滚撤销了这次同意和取消，等待重新确认。现在可以重试。', '这次取消没有完成，订单仍待付款。'];
  if (result === 'declined') return ['拒绝建议，保留订单', '只保存拒绝决定，没有调用取消工具。“拒绝取消”意味着保留这笔购买。', '已保留订单，本次没有执行取消。'];
  if (result === 'executed') return ['已取消，库存只加回一次', '取消工具重新核对主人与待付款状态，放回 2 本。三张表一起提交。再点一次确认，看看库存会不会变成 7。', '订单 1 已取消，2 本笔记本已放回库存。'];
  if (result === 'stale') return ['本人同意了，但取消没有执行', '等待期间已经付款。系统记下同意，订单更新匹配到 0 行，库存没有增加。这个例子不处理退款。', '订单已付款，无法直接取消。请查看售后流程。'];
  if (result === 'unchanged') return ['付款没有改变订单', '只有待付款的订单才能确认付款。这里没有接入支付渠道。', status === 'paid' ? '订单已经付款。' : '订单已取消，请核实支付记录。'];
  return ['付款已经完成', decision === 'waiting' ? '现在点「本人确认取消」。提议还是刚才那一条，订单却已经变了。' : '付款改变的是订单状态，之前的提议决定保持原样。', '订单 1 已付款。'];
}

export default function AgentApproval({ caseId, onCaseChange }) {
  const { lab, busy, response, history, current, steps, full, play, retry } = useOrderReplay(caseId, onCaseChange, true);
  const [title, reason, reply] = current ? feedback(current) : [];
  return <section ref={lab} className="order-flow life-lab approval-lab" aria-label="助手确认实验">
    <h2>助手提议取消订单 1</h2>
    <small>小林 · 笔记本 × 2 · 模拟助手和身份，在浏览器运行 SQLite</small>
    <div aria-live="polite" aria-busy={busy}>
      {current && <>
        <div className="approval-board">
          <div>提议 7<strong>{decisions[current.decision]}</strong></div>
          <div>订单 1<strong>{orders[current.status]}</strong></div>
          <div>可售库存<strong>{current.stock} 本</strong></div>
        </div>
        <div className="life-note"><strong>{title}</strong><p>{reason}</p></div>
        <div className="approval-reply"><small>依据本次结果，助手可以这样说</small>{reply}</div>
      </>}
      {busy && !current && <p>正在准备实验表…</p>}
      {!busy && response.error && <p role="alert">{response.error} <button className="btn" onClick={retry}>重试</button></p>}
    </div>
    <div className="life-actions">
      {Object.entries(actions).map(([id, label]) => <button key={id}
        className={id === 'approve' ? 'btn primary' : 'btn'} disabled={busy || full || !current}
        onClick={() => play([...steps, id])}>{label}</button>)}
    </div>
    {full && <p>已记录 {maxActions} 步。撤回一步或从头开始可以继续。</p>}
    <div className="actions">
      <button className="btn" disabled={busy || !steps.length} onClick={() => play(steps.slice(0, -1))}>撤回一步</button>
      <button className="btn" disabled={busy || !steps.length} onClick={() => play([])}>从头开始</button>
    </div>
    {current && <details>
      <summary>看数据库凭据和操作记录</summary>
      <p>第一个字段是本人的决定，第二个字段说明这条提议是否真正取消了订单。1 表示执行过，0 表示没有。</p>
      <pre><code>{JSON.stringify({ decision: current.decision, executed: current.executed }, null, 2)}</code></pre>
      <p>以下 SQL 用提议号和当前用户号查找仍待确认的记录。付款走单独的订单流程。</p>
      <pre><code>{response.decide.trim()}</code></pre>
      <ol>{history.map((item, i) => <li key={i}>{actions[item.action] || '助手提议'} · {decisions[item.decision]} · {orders[item.status]} · {item.stock} 本</li>)}</ol>
      <small>撤回只重放保留的步骤，不影响任何真实订单。</small>
    </details>}
  </section>;
}
