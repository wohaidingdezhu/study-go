import { validActions } from './order-life.js';

// 教学观察窗能看见全局状态。真实的用户接口不能把他人的订单返回给请求方。
function snapshot(db, approval) {
  const [[status, stock]] = db.exec(`SELECT status, stock FROM lesson_orders o
    JOIN lesson_products p ON p.id = o.product_id WHERE o.id = 1`)[0].values;
  if (!approval) return { status, stock };
  const [[decision, executed]] = db.exec('SELECT decision, executed FROM lesson_cancellations WHERE id = 7')[0].values;
  return { status, stock, decision, executed };
}

// 和 Go 的 transitionInTx 共用条件更新。只有拿到订单数量后才允许回补。
function transition(db, { change, restore }, target, order, owner, failRestore = false) {
  const row = db.exec(change, [target, order, owner])[0]?.values[0];
  if (!row) return false;
  if (target === 'cancelled') {
    const [product, quantity] = row;
    // 只在即将回补时设置临时上限。实验中的 3 + 2 必定超限，回滚也会撤销这条规则。
    if (failRestore) db.run(`CREATE TEMP TRIGGER shelf_limit BEFORE UPDATE ON lesson_products
      WHEN NEW.stock > 4 BEGIN SELECT RAISE(ABORT, 'lesson_shelf_full'); END`);
    db.run(restore, [quantity, product]);
    if (db.getRowsModified() !== 1) throw Error('未找到需要回补的商品');
  }
  return true;
}

// 由模拟的用户操作决定是否确认。订单号必须从这条提议中取出。
function decideCancellation(db, action, sql) {
  const owner = action === 'stranger' ? 202 : 101;
  const decision = action === 'decline' ? 'declined' : 'approved';
  const row = db.exec(sql.decide, [decision, 7, owner])[0]?.values[0];
  if (!row) return 'ignored';
  if (decision === 'declined') return 'declined';
  if (!transition(db, sql, 'cancelled', row[0], owner, action === 'fail')) return 'stale';
  db.run(sql.executed, [7]);
  if (db.getRowsModified() !== 1) throw Error('未能写入执行结果');
  return 'executed';
}

function apply(db, action, sql, approval) {
  if (action === 'suggest') return 'proposal';
  db.run('BEGIN');
  try {
    let result;
    if (approval && action !== 'pay') {
      result = decideCancellation(db, action, sql);
    } else {
      const owner = action === 'other' ? 202 : 101;
      const target = action === 'pay' ? 'paid' : 'cancelled';
      result = transition(db, sql, target, 1, owner, action === 'fault') ? 'committed' : 'unchanged';
    }
    // 订单已付款时，保留“已确认、未执行”的决定。
    db.run(result === 'unchanged' || result === 'ignored' ? 'ROLLBACK' : 'COMMIT');
    return result;
  } catch (error) {
    db.run('ROLLBACK');
    if (error.message === 'lesson_shelf_full') return 'rollback';
    throw error;
  }
}

// SQLite 只演示串行执行和回滚。每次从头重放，撤回和从源码返回都不依赖旧连接。
export function runOrderLab(SQL, steps, statements, approval = false) {
  if (!validActions(steps, approval)) throw Error('无法识别这组操作，请从头开始。');
  const db = new SQL.Database();
  try {
    db.run('PRAGMA foreign_keys = ON');
    db.run(statements.setup);
    const history = [snapshot(db, approval)];
    for (const action of steps) {
      const result = apply(db, action, statements, approval);
      history.push({ action, result, ...snapshot(db, approval) });
    }
    return history;
  } finally {
    db.close();
  }
}
