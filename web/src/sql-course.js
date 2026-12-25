// 图里、浏览器 SQLite 和商品演示共用这两条记录。订单是历史数据，不能据此倒推起始库存。
export const initialProducts = [{ id: 1, name: '笔记本', stock: 5 }, { id: 2, name: '铅笔', stock: 0 }];
export const orders = [{ id: 101, product_id: 1, quantity: 1 }, { id: 102, product_id: 1, quantity: 2 }];

// 每节有独立的地址，浏览器后退和阅读书签都能回到这一小步。
export const sqlSteps = [
  ['table', '读懂一张表'], ['select', '查出商品'], ['where', '按编号找一行'],
  ['sort', '排序和取前几行'], ['create', '建表与约束'], ['insert', '新增一行'],
  ['update', '改库存'], ['rollback', '撤销修改'], ['delete', '删除一行'],
  ['count', '统计订单'], ['join', '把商品名带回来'], ['backend', '从 SQL 到后端'],
];
