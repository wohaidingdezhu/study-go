import { validActions } from './order-life.js';

// 这里是教学观察窗，允许同时看两张表。真实的用户接口不能把他人的订单返回给请求方。
function snapshot(db) {
  const [[status, stock]] = db.exec(`SELECT status, stock FROM lesson_orders o
    JOIN lesson_products p ON p.id = o.product_id WHERE o.id = 1`)[0].values;
  return { status, stock };
}

function apply(db, action, { change, restore }) {
  // 模型只有提议权。本人确认、支付方回调和他人的请求在本页用按钮模拟。
  if (action === 'suggest') return 'proposal';
  const owner = action === 'other' ? 202 : 101;
  const target = action === 'pay' ? 'paid' : 'cancelled';
  db.run('BEGIN');
  try {
    // 故意让第二条 UPDATE 失败。临时规则和前面的写操作会被一起撤销。
    if (action === 'fault') db.run(`CREATE TEMP TRIGGER shelf_limit BEFORE UPDATE ON lesson_products
      WHEN NEW.stock > 4 BEGIN SELECT RAISE(ABORT, 'lesson_shelf_full'); END`);
    const row = db.exec(change, [target, 1, owner])[0]?.values[0];
    if (!row) {
      db.run('ROLLBACK');
      return 'unchanged';
    }
    if (target === 'cancelled') {
      const [product, quantity] = row;
      db.run(restore, [quantity, product]);
      if (db.getRowsModified() !== 1) throw Error('未找到需要回补的商品');
    }
    db.run('COMMIT');
    return 'committed';
  } catch (error) {
    db.run('ROLLBACK');
    if (action === 'fault' && error.message === 'lesson_shelf_full') return 'rollback';
    throw error;
  }
}

// SQLite 只演示串行执行和回滚。每次从头重放，撤回和从源码返回都不依赖旧连接。
export function runOrderLab(SQL, steps, statements) {
  if (!validActions(steps)) throw Error('无法识别这组操作，请从头开始。');
  const db = new SQL.Database();
  try {
    db.run('PRAGMA foreign_keys = ON');
    db.run(statements.setup);
    const history = [snapshot(db)];
    for (const action of steps) {
      const result = apply(db, action, statements);
      history.push({ action, result, ...snapshot(db) });
    }
    return history;
  } finally {
    db.close();
  }
}
