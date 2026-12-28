// 书签只保存操作名称，最多回放 12 步。拒绝未知指令，库存和归属一律由数据库给出。
export const actions = {
  cancel: '本人取消', pay: '确认付款', other: '他人取消', fault: '回补失败', suggest: '助手提议取消',
};
export const maxActions = 12;
export function validActions(steps) {
  return Array.isArray(steps) && steps.length <= maxActions &&
    steps.every(step => typeof step === 'string' && Object.hasOwn(actions, step));
}
