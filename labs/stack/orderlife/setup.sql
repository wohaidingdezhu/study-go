-- 独立教学表。起点是已经下单的那一刻，5 本中有 2 本被订单占用。
CREATE TABLE lesson_products (
    id integer PRIMARY KEY,
    stock integer NOT NULL CHECK (stock >= 0)
);
CREATE TABLE lesson_orders (
    id integer PRIMARY KEY,
    owner_id integer NOT NULL,
    product_id integer NOT NULL REFERENCES lesson_products(id),
    quantity integer NOT NULL CHECK (quantity > 0),
    status text NOT NULL CHECK (status IN ('pending', 'paid', 'cancelled'))
);
INSERT INTO lesson_products VALUES (1, 3);
INSERT INTO lesson_orders VALUES (1, 101, 1, 2, 'pending');

-- 一条提议只对应一位用户的一笔订单。教材中的订单明细在下单后固定。
-- 决定和执行结果分别保存，方便看清“同意了，但订单已付款”的情况。
CREATE TABLE lesson_cancellations (
    id integer PRIMARY KEY,
    owner_id integer NOT NULL,
    order_id integer NOT NULL REFERENCES lesson_orders(id),
    decision text NOT NULL CHECK (decision IN ('waiting', 'approved', 'declined')),
    executed integer NOT NULL DEFAULT 0 CHECK (executed IN (0, 1)),
    CHECK (executed = 0 OR decision = 'approved')
);
INSERT INTO lesson_cancellations (id, owner_id, order_id, decision)
VALUES (7, 101, 1, 'waiting');
