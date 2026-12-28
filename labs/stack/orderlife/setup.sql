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
