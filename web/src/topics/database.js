// 下面的数字来自 read-versions.py 的两个独立连接。只比较行为，不把某台机器的耗时当成结论。
const demo = 'labs/postgres/read-versions.py';
const practice = result => ['需要 Python 3 和已启动的 Docker。脚本创建隔离的 PostgreSQL 16 临时库，首次可能需要下载镜像。结束时自动清理。','python3 ' + demo,result];
const nodes = [['person','连接甲'],['database','商品表'],['person','连接乙']];
const isolation = ['PostgreSQL 事务隔离说明','https://www.postgresql.org/docs/current/transaction-iso.html'];
export const database = {
  index: {
    title:'五万笔订单，怎样找到我的最近二十笔？',
    meaning:'索引是数据库额外维护的查找结构。PostgreSQL 常用的 B 树索引把有序键分布在多个页面中。根页和中间页指路，叶页保存键和定位表记录所需的信息。先缩小范围，再沿相邻叶页有序读取。',
    example:'需要客户 7 的最新订单。只有订单号主键时，可以从最新编号往回找，再过滤其他顾客。建立按客户号、订单号降序排列的复合索引，同一顾客的记录就集中在一个有序范围中。',
    caption:'对照实际查询计划中的扫描行数',nodes:[['server','查询条件'],['file','索引范围'],['database','返回订单']],
    frames:[
      ['定位',0,1,'客户 7','先定位客户号','等候结果','复合键先按 customer_id 排。同一客户内部再按 id 从大到小排。只按订单号搜时，这个顺序不一定合适。'],
      ['首页',1,2,'LIMIT 20','从最大编号读','20 条','只需编号和件数。INCLUDE 把件数带进索引，满足可见性条件时能少读表页。'],
      ['跳过 800',1,2,'OFFSET 800','取 820 条','留下 20 条','本例索引扫描节点实际输出 820 行。数据库还得经过前 800 行，才能把后 20 行交给上层。'],
      ['从上页继续',0,1,'id < 10006','从边界继续','同一页 20 条','保存上一页末尾的唯一编号。固定数据下，游标查询与跳过 800 条的结果相同，本次索引扫描只输出 20 行。'],
    ],
    source:'labs/postgres/query-plans.sql',
    code:[['CREATE INDEX lesson_orders_customer_id_idx','给这条查询建立独立的索引。'],['ON lesson_orders (customer_id, id DESC) INCLUDE (quantity);','括号内是排序键，quantity 只作附带数据。'],['EXPLAIN (ANALYZE, BUFFERS)','实际执行后显示执行计划和页访问情况。这个示例分析的是 SELECT。']],
    boundary:'扫描行数、返回行数和读盘次数是不同指标。索引也会占空间，增加写入成本。计划取决于数据分布和统计信息，不能只靠看见 Index 就判断一定更快。',
    practice:practice('比较最后两行实际扫描节点的 rows。示例数据为 820 和 20，耗时会因机器、缓存等因素变化。'),task:['pagination','看订单翻页实验'],base:'sql',ref:['PostgreSQL 多列索引','https://www.postgresql.org/docs/current/indexes-multicolumn.html'],
  },
  mvcc: {
    title:'有人正在改库存，我为什么还能读到原来的 5？',
    meaning:'MVCC 是多版本并发控制。PostgreSQL 更新时会创建新的行版本。普通查询根据快照判断哪些版本对自己可见。快照是一套可见性信息，无须把整张表复制给每位读者。',
    example:'甲在可重复读事务里第一次查到 5。乙把库存改成 4 并提交。甲在原事务里仍读到 5，另开事务才读到 4。两次查询都直接访问数据库。',
    caption:'同一行，不同的可见版本',nodes,
    frames:[
      ['先读',0,1,'建立快照','旧版本 5','未开始','本例以甲第一次查询建立快照。此时乙的修改还没发生。'],
      ['写入',2,1,'原快照','5 和新版本 4','准备提交','乙能读到自己的修改。其他连接普通读取不会看到乙尚未提交的新值。'],
      ['乙提交',1,0,'仍看到 5','新版本已提交','已完成','甲的可重复读快照早于乙提交。旧版本仍对甲可见，所以还要保留。'],
      ['新事务',1,0,'看到 4','新快照可见 4','已完成','甲结束旧事务再查。数据库确认没有需要旧版本的快照等保留条件后，才可以清理它。'],
    ],
    source:demo,code:[['before = query(read)','甲在自己的连接里读取一次库存。'],['other("UPDATE goods SET stock = 4 WHERE id = 1;")','乙使用另一条连接更新并提交。'],['after = query(read)','仍用甲原来的连接和事务读。'],['fresh = query(read)','甲提交之后，在新事务里读取。']],
    boundary:'MVCC 让普通读和写可以并行，但两个写入者仍可能相互等待。长时间保持旧快照还可能推迟旧版本清理，增加存储和扫描开销。',
    practice:practice('第二行的三个数为 5、5、4。把甲的原快照与最后一次新快照分开看。'),base:'transaction',ref:isolation,
  },
  isolation: {
    title:'同一事务查两次，结果应该一样吗？',
    meaning:'隔离级别规定一个事务能观察到其他事务的哪些变化。以下比较 PostgreSQL 16 普通 SELECT 的行为。读已提交为每条语句取得新快照，可重复读让一个事务中的多次查询沿用同一快照。',
    example:'两次读库存之间，另一个顾客完成购买。读已提交下可能先看到 5，再看到 4，这叫不可重复读。换成可重复读，这两次都看到 5。',
    caption:'切换级别，乙都在两次查询之间提交',nodes,
    frames:[
      ['读已提交',1,0,'5 → 4','乙已提交','减 1 本','第二条语句启动时能看见乙已提交的新值。这是 PostgreSQL 的默认隔离级别。'],
      ['可重复读',1,0,'5 → 5','存在新版本 4','减 1 本','原事务继续使用早先快照。甲在事务结束后重新读取才看到 4。'],
      ['可串行化',0,1,'尝试写入','检查并发依赖','也在操作','若两个事务的效果不能对应某种串行执行顺序，数据库可以中止其中一个。应用要能重新执行整个失败事务。'],
    ],
    source:demo,code:[['for level, expected in [("READ COMMITTED", "4"), ("REPEATABLE READ", "5")]:','用两种隔离级别重放同一时序。'],['query("BEGIN ISOLATION LEVEL " + level + ";")','显式指定当前事务的隔离级别。'],['verify((before, after, fresh), ("5", expected, "4"))','核对第一次、第二次和另开事务的读数。']],
    boundary:'标准还定义了读未提交。PostgreSQL 将其按读已提交处理。对相同范围再次查询时，符合条件的记录集合变化叫幻读。不同数据库对同名级别的实现可能有差别。',
    practice:practice('第一行得到 5、4、4，第二行得到 5、5、4。脚本只实测前两种级别，串行化冲突属于概念说明。'),base:'transaction',ref:isolation,
  },
  locking: {
    title:'最后一本，两个人都看到有货怎么办？',
    meaning:'行锁帮助数据库协调针对同一行的冲突操作。下单时把“库存够不够”和“扣掉这几本”写在同一个带条件的 UPDATE 里，再检查实际修改的行数。',
    example:'只剩 1 本，甲乙都要买。两人的普通查询可能都见到 1。谁提交成功，要看写入时的条件、受影响行数和事务最终结果。',
    caption:'区分普通读、加锁与扣减',nodes,
    frames:[
      ['甲先扣',0,1,'暂未提交','1 已改成 0','准备查询','甲执行扣减，持有冲突写入需要等待的行锁。甲自己已经能读到 0。'],
      ['乙普通读',1,2,'仍未提交','旧版本可读','看到 1','乙能读旧值，这和已经取得购买资格是两件事。'],
      ['乙要锁',2,1,'仍持锁','锁冲突','立即失败','实验用 FOR UPDATE NOWAIT，碰到占用立刻失败。默认的冲突写入通常会等待。'],
      ['提交后',2,1,'已提交','库存 0','更新 0 行','甲提交，乙再执行条件更新。0 不够扣 1，乙没有抢到。若甲回滚，乙则有机会成功。'],
    ],
    source:'labs/stack/store.go',code:[['UPDATE products SET stock = stock - $2','减去第二个参数指定的购买数量。'],['WHERE id = $1 AND stock >= $2\x60, value.ProductID, value.Quantity)','限定商品号和库存条件。右侧 Go 代码提供参数。'],['if updated.RowsAffected() == 0 {','没有修改行时，不应继续提交成功订单。']],
    boundary:'多行加锁顺序不一致可能造成死锁，例如甲先锁商品 1、乙先锁商品 2，又互相等待。按固定顺序取得锁、缩短事务，并在被中止时安全重试。',
    practice:practice('第三行应出现“普通读为 1”“立即加锁失败”和“更新 0 行”。例子用 NOWAIT 演示冲突，随后另发一条扣减语句。'),task:['database','打开最后一本的并发演示'],base:'transaction',
  },
};
