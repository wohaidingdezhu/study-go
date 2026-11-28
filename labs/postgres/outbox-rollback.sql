-- 用 psql 运行。所有练习表只在当前连接可见，断开连接后由数据库清理。
\set ON_ERROR_STOP on
CREATE TEMP TABLE lab_stock (id integer PRIMARY KEY, stock integer NOT NULL CHECK (stock >= 0));
CREATE TEMP TABLE lab_orders (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_key text UNIQUE NOT NULL
);
CREATE TEMP TABLE lab_outbox (
    order_id integer PRIMARY KEY REFERENCES lab_orders(id),
    -- 人为故障开关：第一轮拒绝写入任何事件，第二轮只移除这一条约束。
    CONSTRAINT lesson_reject_event CHECK (false)
);
INSERT INTO lab_stock VALUES (1, 1);

-- 四个观察点用同一条查询，按库存、订单数、事件数对照。
CREATE TEMP VIEW lab_snapshot AS
SELECT stock,
       (SELECT count(*) FROM lab_orders) AS orders,
       (SELECT count(*) FROM lab_outbox) AS events
FROM lab_stock WHERE id = 1;

SELECT 'initial' AS stage, * FROM lab_snapshot;
BEGIN;
INSERT INTO lab_orders (request_key) VALUES ('buyer-a') RETURNING id AS order_id \gset
UPDATE lab_stock SET stock = stock - 1 WHERE id = 1 AND stock >= 1;
-- 这个连接能看到自己的未提交写入。其他连接还不能据此确认订单成功。
SELECT 'before_event' AS stage, * FROM lab_snapshot;

-- 仅这一条语句预期报错。记下错误码，并结束已经失败的整笔事务。
\set ON_ERROR_STOP off
INSERT INTO lab_outbox (order_id) VALUES (:order_id);
\set event_sqlstate :SQLSTATE
\set ON_ERROR_STOP on
ROLLBACK;
SELECT :'event_sqlstate' = '23514' AS saw_check_violation \gset
\if :saw_check_violation
SELECT 'rolled_back' AS stage, * FROM lab_snapshot;
\else
DO $$ BEGIN RAISE EXCEPTION 'Expected CHECK violation (SQLSTATE 23514) during event insertion'; END $$;
\endif

-- 恢复事件写入，用同一个键重试。第一次插入的订单和它占用的唯一键已回滚。
ALTER TABLE pg_temp.lab_outbox DROP CONSTRAINT lesson_reject_event;
BEGIN;
INSERT INTO lab_orders (request_key) VALUES ('buyer-a') RETURNING id AS order_id \gset
UPDATE lab_stock SET stock = stock - 1 WHERE id = 1 AND stock >= 1;
INSERT INTO lab_outbox (order_id) VALUES (:order_id);
COMMIT;
SELECT 'committed' AS stage, * FROM lab_snapshot;
