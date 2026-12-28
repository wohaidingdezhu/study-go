-- $1 是程序选好的目标状态，$2 是订单号，$3 是已核实的用户编号。
-- 把检查和修改放在同一句里。没有改到行，就没有回补库存的凭据。
UPDATE lesson_orders SET status = $1
WHERE id = $2 AND owner_id = $3
  AND status = 'pending'
RETURNING product_id, quantity;
