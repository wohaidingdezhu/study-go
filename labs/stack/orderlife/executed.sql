-- 只有订单状态和库存都改好了，才给提议记上执行成功。与前两次写入一起提交。
UPDATE lesson_cancellations SET executed = 1
WHERE id = $1 AND decision = 'approved';
