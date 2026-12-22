// Day 6 从工具已算完、还没提交的瞬间开始。领取每一步都递增代次，只有提交才追加事件。
export const pausedRun = {
  phase: 'paused', epoch: 2, calls: 1, events: ['run_created', 'tool_requested'],
  message: '甲查到了数据库手册，结果只在甲的内存里。它暂停了，数据库还在等工具返回。',
};

export function advanceRun(run, action) {
  if (action === 'reset') return pausedRun;
  if (run.phase === 'paused') {
    if (action === 'claim') return { ...run, message: '接手失败。甲虽然暂停了，但它的租约还有效。等租约到期再试。' };
    if (action === 'expire') return { ...run, phase: 'expired', message: '租约到期了。数据库里的进度没有改变，乙现在可以领取这一步。' };
    if (action === 'cancel') return {
      ...run, phase: 'cancelled', events: [...run.events, 'run_cancelled'],
      message: '取消先写入数据库，待执行的请求被清除。让甲恢复，看看手里的结果还能不能保存。',
    };
  }
  if (run.phase === 'expired' && action === 'claim') return {
    ...run, phase: 'claimed', epoch: run.epoch + 1, calls: run.calls + 1,
    message: '乙读到的最后一步是请求查手册，于是重新查询。甲、乙都算过一次，数据库里还没有工具结果。',
  };
  if (run.phase === 'claimed' && action === 'commit') return {
    ...run, phase: 'saved', events: [...run.events, 'tool_completed'],
    message: '乙的代次和租约有效，数据库保存了工具结果。现在可以把结果交给模型组织回答。',
  };
  if (run.phase === 'saved' && action === 'finish') return {
    ...run, phase: 'finished', epoch: run.epoch + 1, events: [...run.events, 'run_completed'],
    message: '乙再次领取任务，生成并保存了答案。代次又加了 1，这次没有发生故障。',
  };
  if (action === 'late' && ['finished', 'cancelled'].includes(run.phase)) {
    const reason = run.phase === 'cancelled' ? '任务已取消，运行状态和有效租约都不再满足提交条件。'
      : '甲拿的是第 2 代租约，任务已完成且代次已变。';
    return { ...run, phase: 'checked', message: '甲的迟到提交被拒绝。' + reason + '数据库没有增加事件。' };
  }
  return run;
}

// Day 7 只模拟同一问题、未指定版本的请求。任务保存的是接收时的版本，不随默认值变化。
export const releaseStart = {
  active: 'v1', tasks: [{ name: '甲', version: 'v1' }], audit: [],
  message: '甲已经排队。先试着发布缺少手册权限的候选，观察它能不能改变默认版本。',
};

export function advanceRelease(state, action, reports) {
  if (action === 'reset') return releaseStart;
  if (state.done) return state;
  if (action === 'retry' && state.active === 'v2') {
    return { ...state, message: '返回原任务甲。问题和幂等键都相同，服务认出这是同一次请求。甲仍用 v1，队列里没有新增任务。' };
  }
  if (action === 'create' && state.active === 'v2' && state.tasks.length === 1) {
    return { ...state, tasks: [...state.tasks, { name: '乙', version: state.active }],
      message: '换新键后，乙作为独立任务排队。试着回滚，比较两条命令对当前版本的预期。' };
  }
  if (state.tasks.length === 2 && state.active === 'v1') {
    if (action === 'bothV1') return { ...state, message: '再看看乙创建时保存的版本。回滚只改了默认版本，没有重写队列。' };
    if (action === 'pinned') return { ...state, done: true, message: '预测正确。甲和乙都在回滚后执行，各自读取创建时保存的版本。' };
    return state;
  }
  const publishing = state.active === 'v1' && ['regression', 'v2'].includes(action);
  const rollingBack = state.tasks.length === 2 && ['stale', 'rollback'].includes(action);
  if (!publishing && !rollingBack) return state;

  // 固定样本通过后还要核对预计的当前版本，防止迟到的命令覆盖刚完成的发布。
  const target = rollingBack ? 'v1' : action;
  const report = reports.find(item => item.release === 'ops-runbook-' + target);
  if (!report) return { ...state, message: '找不到这个版本的评估报告，保留当前版本。' };
  if (!report.passed) return { ...state, report, rejected: report, message: '发布被拒。候选没有查手册的权限，默认版本和变更记录都没有改变。' };
  const expected = action === 'rollback' ? 'v2' : 'v1';
  if (state.active !== expected) return { ...state, report, message: '命令已过期。它以为当前还是 v1，但实际已经是 v2。即使样本通过，也不能切换。' };
  return { ...state, report, active: target, audit: [...state.audit, state.active + ' → ' + target],
    message: rollingBack ? '默认版本已回到 v1。现在启动执行程序，先猜两项任务分别会用哪一版。'
      : '发布成功。同一句问题再发一次，先复用甲的幂等键，再换一个新键。幂等键用来识别同一次请求。' };
}
