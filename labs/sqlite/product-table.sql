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

-- 两条历史订单用于练习查明细。SQLite 需要显式开启外键检查。
PRAGMA foreign_keys = ON;
CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0)
);
INSERT INTO orders (id, product_id, quantity) VALUES (101, 1, 1), (102, 1, 2);

-- ON 用订单里的商品号找对应商品，每次匹配都保留订单自己的购买件数。
SELECT orders.id, products.name, orders.quantity
FROM orders
JOIN products ON orders.product_id = products.id
ORDER BY orders.id;

-- 比较两个不同含义的编号。本例没有编号为 101 或 102 的商品，数出来是 0。
SELECT COUNT(*) AS matches_by_order_id
FROM orders JOIN products ON orders.id = products.id;
