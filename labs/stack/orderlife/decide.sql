-- 当前用户只能处理自己的待确认提议。两个请求都来确认时，只有一个能改到行。
UPDATE lesson_cancellations SET decision = $1
WHERE id = $2 AND owner_id = $3 AND decision = 'waiting'
RETURNING order_id;
