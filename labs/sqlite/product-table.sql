-- 在新的 SQLite 临时库里运行。主键标识商品，库存必须是非负数。
CREATE TABLE products (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    stock INTEGER NOT NULL CHECK (stock >= 0)
);
INSERT INTO products (id, name, stock) VALUES (1, '笔记本', 5), (2, '铅笔', 0);
SELECT id, name, stock FROM products ORDER BY id;

-- 按编号读取，再比较「没找到」和「找到了但已售罄」各有几行。
SELECT name, stock FROM products WHERE id = 1;
SELECT COUNT(*) AS matches_999 FROM products WHERE id = 999;
SELECT COUNT(*) AS matches_2 FROM products WHERE id = 2;

-- 事务里可以先看到自己做的改动。回滚后再查，观察刚才那次扣减。
BEGIN;
UPDATE products SET stock = stock - 1 WHERE id = 1 AND stock >= 1;
SELECT stock AS during_sale FROM products WHERE id = 1;
ROLLBACK;
SELECT stock AS after_rollback FROM products WHERE id = 1;
