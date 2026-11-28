// 教学模型固定商品 1，只接收页面给出的有效键和数量。每次打开练习都从五件库存开始。
export function newShop() {
  return { stock: 5, orders: [] };
}

export const outcomes = {
  created: '201 · 创建新订单',
  replay: '200 · 返回原订单',
  conflict: '409 · 同键改参',
  shortage: '409 · 库存不足',
};

export function submitOrder(shop, key, quantity) {
  // 和 Go、Java 内存实现一样先查旧键。顺序很重要，卖光后仍可找回成功的订单。
  const previous = shop.orders.find(order => order.key === key);
  if (previous) {
    if (previous.quantity !== quantity) {
      return { shop, outcome: 'conflict', reason: '这个键已用于购买 ' + previous.quantity + ' 件。服务拒绝修改原订单，错误码为 idempotency_conflict。' };
    }
    return { shop, outcome: 'replay', reason: '订单 #' + previous.id + ' 已按相同数量创建，本次返回原订单，库存保持不变。' };
  }
  if (shop.stock < quantity) {
    return { shop, outcome: 'shortage', reason: '这是新的下单请求，但库存不足。错误码为 out_of_stock，这次没有保存幂等键。' };
  }

  // 只有成功新建才一起更新库存与订单。保留旧状态，页面可以对照提交前后的数值。
  const order = { id: shop.orders.length + 1, key, quantity };
  const next = { stock: shop.stock - quantity, orders: [...shop.orders, order] };
  return { shop: next, outcome: 'created', reason: '第一次成功使用这个键，已创建订单 #' + order.id + ' 并扣除 ' + quantity + ' 件。' };
}
