import { useEffect, useMemo, useRef, useState } from 'react';
import { actions, maxActions } from '../order-life.js';
import { useSqlWorker } from '../useSqlWorker.js';

const names = { pending: '待付款', paid: '已付款', cancelled: '已取消' };

// 根据数据库实际结果解释这次操作。每条提示都给出一个可以继续观察的细节。
function explain({ action, result, status }) {
  if (!action) return ['先点两次「本人取消」', '小林买了 2 本。货架上原有 5 本，已经为这笔订单留出 2 本。看看第二次取消会不会让库存变成 7 本。'];
  if (result === 'proposal') return ['助手提出建议，尚未执行', '模型说“建议取消”只是一段文字。这里没有执行写入。即使本人确认，后端仍要检查订单归属和当前状态。'];
  if (result === 'rollback') return ['库存写入失败，两步一起撤销', '这次故意把货架上限设为 4 本。加到 5 本时数据库报错，回滚后订单仍待付款，临时限制也已撤销。再点「本人取消」试试。'];
  if (action === 'other') return ['订单不属于这位用户', '小林的编号是 101，另一位用户的编号是 202。即使知道订单号 1，也没有改到记录。这里是教学观察视角，实际接口不应向对方展示小林的订单。'];
  if (result === 'committed') return action === 'pay'
    ? ['付款已确认，库存不再扣', '买入时已经扣过 2 本。现在试试「本人取消」，观察已付款订单能否直接退回库存。']
    : ['取消成功，放回 2 本', '更新命中 1 行，数据库返回原订单数量 2。再点「本人取消」，观察同一条条件还成立吗？'];
  if (action === 'fault') return ['尚未到回补这一步', '订单已离开待付款，第一条更新没有命中。点「从头开始」再试「回补失败」，才能看到第二条更新报错。'];
  if (status === 'paid') return action === 'pay'
    ? ['重复付款通知，没有再次扣库存', '订单已付款，更新要求订单仍在待付款。重复收到相同通知，数据库里的结果保持不变。']
    : ['已付款，不能直接取消', '款项已确认，需要走售后和退款流程。仅把库存加回去会漏掉资金处理。'];
  return action === 'pay'
    ? ['已取消，不能直接改成已付款', '库存已归还。如果支付方真的扣了钱，要核对支付记录并处理退款，不能凭订单状态断言没有扣款。']
    : ['重复取消，库存仍是 5 本', '第一次取消后状态已变，第二次更新命中 0 行，跳过回补。这就是这次取消操作的幂等性。'];
}

function Trace({ current, change, restore }) {
  const { action, result } = current;
  if (!action || result === 'proposal') return null;
  const matched = result !== 'unchanged';
  return <details>
    <summary>查看本次 SQL 和执行顺序</summary>
    <p>① BEGIN 开始事务。用参数填入目标状态、订单号和当前用户号。</p>
    <pre><code>{change.trim()}</code></pre>
    <p>② $1 = {action === 'pay' ? 'paid' : 'cancelled'}，$2 = 1，$3 = {action === 'other' ? 202 : 101}。命中 {matched ? '1 行，返回商品号 1 和数量 2' : '0 行，没有要回补的记录'}。</p>
    {matched && action !== 'pay' && <>
      <pre><code>{restore.trim()}</code></pre>
      <p>新语句重新编号。$1 = 2 本，$2 = 商品 1。{result === 'rollback' ? '超出本次上限 4，写入失败。' : '写入成功。'}</p>
    </>}
    <p>③ {result === 'committed' ? 'COMMIT 提交修改。' : 'ROLLBACK 结束事务，不保留这次改动。'}</p>
  </details>;
}

export default function OrderLife({ caseId, onCaseChange }) {
  const [retry, setRetry] = useState(0);
  const request = useMemo(() => ({ steps: caseId ? caseId.split('.') : [] }), [caseId, retry]);
  const { busy, response } = useSqlWorker(request);
  const lab = useRef(null);
  const initial = useRef(caseId);
  useEffect(() => {
    if (initial.current) lab.current?.scrollIntoView();
  }, []);
  const { steps } = request;
  const history = response?.results;
  const current = history?.at(-1);
  const before = history?.at(-2) || current;
  const [headline, note] = current ? explain(current) : [];
  const full = steps.length >= maxActions;
  const play = list => onCaseChange(list.join('.') || null);

  return <section className="order-flow life-lab" ref={lab} aria-label="订单状态实验">
    <h2>动手试一笔订单</h2>
    <small>浏览器内运行 SQLite · 模拟身份和付款，不会实际扣款</small>
    <div aria-live="polite" aria-busy={busy}>
      {current && <>
        <div className="life-board">
          <div><small>订单 1 · 小林</small><strong>{names[current.status]}</strong></div>
          <div className="scene-shelf" aria-hidden="true">{Array.from({ length: 5 }, (_, i) =>
            <span className={i >= current.stock ? 'sold' : ''} key={i} />)}</div>
          <div><small>可售库存</small><strong>{current.action ? before.stock : 5} → {current.stock} 本</strong></div>
        </div>
        <div className="life-note"><strong>{headline}</strong><p>{note}</p></div>
      </>}
      {busy && !current && <p>正在打开临时数据库…</p>}
      {!busy && response.error && <p role="alert">{response.error} <button className="btn" onClick={() => setRetry(n => n + 1)}>重试</button></p>}
    </div>
    <div className="life-actions">{Object.entries(actions).map(([id, label]) =>
      <button key={id} className={'btn' + (id === 'cancel' ? ' primary' : '')}
        disabled={busy || full || !current} onClick={() => play([...steps, id])}>{label}</button>)}</div>
    {full && <p>这轮已经记录 {maxActions} 步。撤回一步或从头开始，可以继续尝试。</p>}
    <div className="actions">
      <button className="btn" disabled={busy || !steps.length} onClick={() => play(steps.slice(0, -1))}>撤回一步</button>
      <button className="btn" disabled={busy || !steps.length} onClick={() => play([])}>从头开始</button>
    </div>
    {current && <>
      <Trace current={current} change={response.change} restore={response.restore} />
      {!!steps.length && <details>
        <summary>操作记录 · {history.length - 1} 步</summary>
        <ol>{history.slice(1).map((item, i) => <li key={i}>{actions[item.action]} · {names[item.status]} · {item.stock} 本</li>)}</ol>
        <small>撤回会从头重放保留的操作。真实订单不能靠浏览器撤回。</small>
      </details>}
    </>}
  </section>;
}
