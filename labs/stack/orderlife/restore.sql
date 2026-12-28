-- 回补数量和商品号都来自刚才改过的订单，不能由网页或模型填写。
UPDATE lesson_products SET stock = stock + $1
WHERE id = $2;
