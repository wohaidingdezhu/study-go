-- 在项目根目录运行 sqlite3 -header -column :memory: < labs/sqlite/product-table.sql
-- :memory: 表示临时数据库。关掉程序就清空。每行开头的两个短横线表示注释。
-- 1. 先创建空表。括号里是各列的名字、类型和填写规则。
CREATE TABLE products (
    id INTEGER PRIMARY KEY,  -- 整数编号唯一标识一种商品，和显示时排第几行无关。
    name TEXT NOT NULL,      -- 名称是文本。NOT NULL 要求必须有值。
    stock INTEGER NOT NULL CHECK (stock >= 0)  -- 库存不能缺失，不能小于 0。
);
-- 2. 插入两行。VALUES 后每对括号是一行，值与上面的列按位置对应。
INSERT INTO products (id, name, stock) VALUES (1, '笔记本', 5), (2, '铅笔', 0);
SELECT id, name, stock FROM products ORDER BY id;

-- 3. 读的时候先找表，再看条件，最后看要返回哪些列。这是理解语句的顺序。
SELECT name, stock  -- 只取名称和库存。
FROM products       -- 从商品表中找。
WHERE id = 1;       -- 只留下 1 号商品。分号表示这条 SQL 结束。
-- COUNT(*) 把匹配的行数变成一个数字。AS 给这个数字所在的结果列起名字。
SELECT COUNT(*) AS matches_999 FROM products WHERE id = 999; -- 没有 999 号，匹配 0 行。
SELECT COUNT(*) AS matches_2 FROM products WHERE id = 2;     -- 铅笔库存是 0，仍匹配 1 行。

-- 4. BEGIN 开启事务，假设刚扣完库存就发现订单写不成，需要撤销本次扣减。
BEGIN;
UPDATE products           -- 修改已有记录。
SET stock = stock - 1     -- 右边先计算 5 - 1，再把结果 4 写回左边的库存列。
WHERE id = 1 AND stock >= 1;  -- 编号和库存条件要同时成立。
SELECT stock AS during_sale FROM products WHERE id = 1;
ROLLBACK;                 -- 撤销这组操作，库存从 4 恢复为 5。
SELECT stock AS after_rollback FROM products WHERE id = 1;

-- 5. 另建一张订单表，保存两笔历史购买。SQLite 要在事务外开启外键检查。
PRAGMA foreign_keys = ON;
CREATE TABLE orders (
    id INTEGER PRIMARY KEY,    -- 订单编号，每笔订单各有一个。
    product_id INTEGER NOT NULL REFERENCES products(id),  -- 必须能在商品表找到这个商品号。
    quantity INTEGER NOT NULL CHECK (quantity > 0)          -- 每笔购买至少 1 件。
);
INSERT INTO orders (id, product_id, quantity) VALUES (101, 1, 1), (102, 1, 2);

-- 6. 订单商品号相同就分到同一组。两笔订单一共买了 1 + 2 = 3 本。
SELECT product_id, COUNT(*) AS bills, SUM(quantity) AS units
FROM orders
GROUP BY product_id;

-- 7. 点号左边是表名，右边是列名。两笔订单都能配到商品 1，名称都是笔记本。
SELECT orders.id, products.name, orders.quantity
FROM orders
JOIN products ON orders.product_id = products.id
ORDER BY orders.id;

-- 如果拿订单号配商品号，101 和 102 都找不到对应商品，匹配数为 0。
SELECT COUNT(*) AS matches_by_order_id
FROM orders JOIN products ON orders.id = products.id;
