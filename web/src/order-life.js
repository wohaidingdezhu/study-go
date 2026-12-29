// 书签只保存操作名称，最多回放 12 步。拒绝未知指令，库存和归属一律由数据库给出。
export const actions = {
  cancel: '本人取消', pay: '确认付款', other: '他人取消', fault: '回补失败', suggest: '助手提议取消',
};
export const maxActions = 12;
export const approvalActions = {
  approve: '本人确认取消', decline: '拒绝提议', pay: '先完成付款', stranger: '他人代确认', fail: '确认时回补失败',
};
export function validActions(steps, approval = false) {
  const allowed = approval ? approvalActions : actions;
  return Array.isArray(steps) && steps.length <= maxActions &&
    steps.every(step => typeof step === 'string' && Object.hasOwn(allowed, step));
}
