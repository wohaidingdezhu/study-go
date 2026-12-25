import { initialProducts, orders } from './sql-course.js';

// 每次都创建独立的内存库。即便示例删除了行，换一个例子时原表依旧完整。
export function runSQL(SQL, text) {
  const db = new SQL.Database();
  try {
    db.run(`PRAGMA foreign_keys = ON;
      CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, stock INTEGER NOT NULL CHECK(stock >= 0));
      CREATE TABLE orders (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id),
                           quantity INTEGER NOT NULL CHECK(quantity > 0));`);
    // 问号是值的位置。商品名称和数量由数据库驱动绑定，无须把文本拼接成 SQL。
    for (const { id, name, stock } of initialProducts) db.run('INSERT INTO products VALUES (?, ?, ?)', [id, name, stock]);
    for (const { id, product_id, quantity } of orders) db.run('INSERT INTO orders VALUES (?, ?, ?)', [id, product_id, quantity]);

    // 先读列名再取行，确保查不到商品时仍能画出空表。限制显示规模，避免长结果挤满手机。
    const results = [];
    for (const statement of db.iterateStatements(text)) {
      const columns = statement.getColumnNames();
      if (columns.length > 8 || (columns.length && results.length >= 6)) throw Error('一次最多显示 8 列、6 组结果，请缩小查询范围。');
      const rows = [];
      while (statement.step()) {
        if (rows.length >= 30) throw Error('结果超过 30 行。可以在查询末尾加 LIMIT 30 再运行。');
        rows.push(statement.get().map(value => {
          if (value instanceof Uint8Array) return '[二进制数据]';
          if (typeof value === 'string' && value.length > 200) return value.slice(0, 200) + '…';
          return value;
        }));
      }
      if (columns.length) results.push({ columns, rows });
    }
    return results;
  } finally {
    db.close();
  }
}
