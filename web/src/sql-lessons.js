// “代码”和“读法”逐行对应。演示和编辑器实际运行同一份 SQL，解释不会拼进查询。
const showProducts = ['SELECT * FROM products ORDER BY id;', '重新查整张商品表，按编号从小到大看变化。'];
const byId = (id, label, note) => ({
  label, note, filterId: id,
  lines: [
    ['SELECT name, stock', '带回名称和库存。英文逗号分开两列。'],
    ['FROM products', '去商品表找。'],
    [`WHERE id = ${id};`, `只留下编号等于 ${id} 的行。等号在这里表示比较。`],
  ],
});
const sell = (id, label, note) => ({
  label, note,
  lines: [
    ['UPDATE products', '准备修改商品表。'],
    ['SET stock = stock - 1', '读出原库存，减去 1，把新值写回库存列。'],
    [`WHERE id = ${id} AND stock >= 1;`, `只动编号 ${id}，而且至少还剩 1 件。AND 表示两个条件都要成立。`],
    showProducts,
  ],
});
const finish = (action, label, note) => ({
  label, note, captions: ['扣减后，事务内看到的库存', '事务结束后重新读取'],
  lines: [
    ['BEGIN;', '开始一组可以一起确认或撤销的操作。'],
    ['UPDATE products SET stock = stock - 1', '减少一件库存。'],
    ['WHERE id = 1 AND stock >= 1;', '只卖有货的 1 号商品。'],
    ['SELECT stock FROM products WHERE id = 1;', '先在这组操作里面看库存。'],
    [action + ';', action === 'ROLLBACK' ? '撤销这组操作。' : '确认这组操作。'],
    ['SELECT stock FROM products WHERE id = 1;', '再读一次，和上面那格数字对照。'],
  ],
});

export const lessons = {
  select: {
    title: '把商品从表里读出来',
    intro: '店员想要一张价签旁的库存清单，只需要名字和剩余数量。查询就是从现有记录里取出需要的信息，原表仍然保留。',
    flow: ['找到商品表', '保留两行', '取指定的列'],
    examples: [
      { label: '名称和库存', lines: [
        ['SELECT name, stock', 'SELECT 表示要看哪些列。name 是名字，stock 是库存。'],
        ['FROM products;', 'FROM 表示去哪张表取。英文分号标记一句 SQL 结束。'],
      ], note: '结果里有两种商品，只有名称和库存两列。编号没有显示，但还保存在原表里。' },
      { label: '所有列', lines: [
        ['SELECT *', '星号在这里表示原表的所有列。'],
        ['FROM products;', '仍然从这张商品表读取。'],
      ], note: '编号 id 又出现了。只想要库存时，可把星号换成 stock。' },
    ],
    detail: '读的时候可以先找 FROM，知道表名，再回头看 SELECT。换行方便人阅读，两行合起来是一条指令。没有写排序规则时，数据库不保证哪行排在前面。',
  },
  where: {
    title: '只查一件商品的库存',
    intro: '店员问“笔记本还有多少？”笔记本的编号是 1。WHERE 像一张筛网，只让条件成立的行进入结果。切换下方的编号，看原表中哪些行会留下。',
    flow: ['FROM 找表', 'WHERE 筛行', 'SELECT 取列'],
    examples: [
      byId(1, '1 号 · 有货', '查到 1 行，库存是 5。编号用于筛选，即使结果里没显示 id 也能用它找商品。'),
      byId(2, '2 号 · 售罄', '查到 1 行，有名字“铅笔”，库存那一格是 0。这件商品存在，只是暂时卖完了。'),
      byId(999, '999 · 没找到', '结果里有列名，却没有数据行。数据库成功做完查询，但没找到编号 999。不能据此说库存为 0。'),
    ],
    detail: '项目的查商品接口会把“找到铅笔”处理成正常响应，即使库存为 0。只有确实找不到对应行时，才会走商品不存在的分支。连接数据库失败还要单独处理。',
  },
  sort: {
    title: '先排顺序，再取第一行',
    intro: '店员要先补货给库存最少的商品。ORDER BY 指明排序依据，LIMIT 限制最多返回多少行。',
    flow: ['两种商品', '按库存排序', '只看第一行'],
    examples: [['ASC','最少','铅笔，剩 0 支'], ['DESC','最多','笔记本，剩 5 本']].map(([direction, label, result]) => ({
      label: '库存' + label, note: '排在最前面的是' + result + '。原表依然有两行。',
      lines: [
        ['SELECT name, stock FROM products', '从商品表取出名称和库存。'],
        [`ORDER BY stock ${direction}, id ASC`, `库存从${direction === 'ASC' ? '小到大' : '大到小'}排。库存相同时让编号小的在前。`],
        ['LIMIT 1;', '即使有很多商品，也只带回排在第一位的那一行。'],
      ],
    })),
    detail: '排序决定展示次序。索引是数据库另外维护的查找结构，像书后的目录，合适时能少读一些记录或省去额外排序。维护索引也要占空间、花时间，两行小表未必值得额外建索引。',
  },
  create: {
    title: '空表怎样规定每一格能填什么',
    intro: '店员要试卖新品。另建一张临时示例表 samples，先规定列名和填写规则，再登记一把尺子。原来的商品表不动。',
    flow: ['定列名', '定填写规则', '登记尺子'],
    examples: [{ label: '新建样品表', lines: [
      ['CREATE TABLE samples (', '创建名叫 samples 的空表。括号里逐列说明。'],
      ['  id INTEGER PRIMARY KEY,', '编号用整数。主键让每行拥有唯一的编号。'],
      ['  name TEXT NOT NULL,', '名字用文本，不能缺值。NULL 表示没有值，和空字符串、数字 0 含义不同。'],
      ['  stock INTEGER NOT NULL CHECK (stock >= 0)', '库存必填。CHECK 要求库存不能小于 0。'],
      [');', '结束列的定义，表建好了，里面还没有商品。'],
      ["INSERT INTO samples VALUES (3, '尺子', 8);", '按刚才三列的顺序放入编号、名字、库存。文本用英文单引号。'],
      ['SELECT * FROM samples;', '读取刚登记的样品。'],
    ], note: '表结构规定了怎样存。3、尺子、8 才是实际存进去的一条数据。' }],
    detail: '这些填写规则统称约束。试着把 8 改成 -1，检查约束就会拒绝这行。这里演示 SQLite，它对一般列的类型处理较灵活。不同数据库的类型规则会有差异。',
  },
  insert: {
    title: '新到一批橡皮，添一行记录',
    intro: '橡皮第一次到货，店里还没有它的记录。用 INSERT 新增一行，明确写出每个值要填到哪一列。',
    flow: ['原有 2 行', '新增橡皮', '现在 3 行'],
    examples: [{ label: '登记 6 块橡皮', lines: [
      ['INSERT INTO products (id, name, stock)', '往商品表里填三个格子，依次是编号、名称和库存。'],
      ["VALUES (3, '橡皮', 6);", '依次填入 3、橡皮、6。位置必须与上面列名的顺序对应。'],
      showProducts,
    ], note: '新增的是编号 3 的整行。前两行仍在。若把 3 改成已使用的 1，主键约束会阻止重复编号。' }],
    detail: '如果同一种橡皮下次又来了 2 块，就需要修改已有的库存。再登记一条同编号的商品会让人无法判断该读哪一行。',
  },
  update: {
    title: '卖出一本，库存怎样从 5 变成 4',
    intro: 'UPDATE 修改已有记录。先看 WHERE 圈中了哪些行，再读 SET 对这些行做什么。示例只演示扣库存，完整下单还要写订单。',
    flow: ['按编号找', '检查够不够', '够才扣 1'],
    examples: [
      sell(1, '卖笔记本', '笔记本从 5 变成 4。铅笔的编号不同，不受影响。'),
      sell(2, '卖铅笔', '铅笔符合编号条件，但 0 不满足至少有 1 支的要求。没有行被修改。'),
    ],
    detail: '省掉 WHERE 会尝试改整张表。真实项目先检查修改范围，还要看数据库报告的影响行数。改了 0 行，可能是库存不足，也可能没有这个商品，需要再核对。',
  },
  rollback: {
    title: '扣完库存，订单没写成怎么办',
    intro: '事务把几条操作放在一组里。假设扣库存后写订单失败，程序可以撤销本次扣减。这里省略写订单的代码，专门比较结束事务的两种方式。',
    flow: ['原来 5 本', '暂时扣到 4', '撤销或确认'],
    examples: [
      finish('ROLLBACK','撤销 ROLLBACK','先看到 4，再看到 5。撤销让这次扣减没有留下来。'),
      finish('COMMIT','确认 COMMIT','两次都是 4。这次扣减在当前数据库里生效了。重新运行示例会另建临时库。'),
    ],
    detail: '要让扣库存和写订单一起成功或一起撤销，必须把两步放在同一个数据库事务里。已经发给顾客的短信无法靠数据库回滚撤回。',
  },
  delete: {
    title: '删除记录和库存清零有什么区别',
    intro: '铅笔卖完了，店里可能还会进货。保留库存为 0 的记录，名字依然查得到。DELETE 则会移除匹配的整行。',
    flow: ['查删除范围', '删除铅笔行', '复查商品表'],
    examples: [{ label: '移除铅笔', captions: ['删除前先确认目标', '删除后剩余的商品'], lines: [
      ['SELECT * FROM products WHERE id = 2;', '先用完全相同的条件确认将要删掉哪一行。'],
      ['DELETE FROM products', '准备从商品表删除记录。'],
      ['WHERE id = 2;', '限定只删除铅笔。遗漏条件会尝试删除所有行。'],
      showProducts,
    ], note: '只剩笔记本。再查 2 号会得到零行，已无法读到库存 0。' }],
    detail: '历史订单还引用着 1 号笔记本。这个例子启用了外键检查，直接删除 1 号会被拒绝。商店常用“已下架”标记保留商品历史。',
  },
  count: {
    title: '两笔订单，一共卖了几件',
    intro: '换到订单表 orders。一行代表一笔只买一种商品的订单。id 是订单号，product_id 是商品号，quantity 是这一笔买了几件。两笔历史订单和当前库存分开记录。',
    source: 'orders', flow: ['看商品号', '相同的分组', '数行并求和'],
    examples: [{ label: '按商品汇总', lines: [
      ['SELECT product_id,', '每组显示对应的商品号。'],
      ['  COUNT(*) AS bills,', 'COUNT(*) 数这一组的行数。AS 给结果列起名 bills，表示订单笔数。'],
      ['  SUM(quantity) AS units', 'SUM 把这一组每一行的购买数量相加，结果列叫 units。'],
      ['FROM orders', '从历史订单表读取。'],
      ['GROUP BY product_id;', '相同商品号放一组，每组输出一行。'],
    ], note: '商品 1 有两笔订单，所以 bills 是 2。两次各买了 1 本和 2 本，所以 units 是 3。' }],
    detail: '订单记录的是买走的数量，商品表记录的是当前库存。历史订单已经发生过，不能再拿现在的 5 本减去 3 本。铅笔没有订单，因此不会出现在这份分组结果里。',
  },
  join: {
    title: '订单里只有编号，怎么显示商品名',
    intro: '订单把商品号记在 product_id 里。JOIN 按指定条件把两张表中的行配成一行。沿着商品号 1 找到商品表，就读到了笔记本。',
    source: 'both', flow: ['订单 101 和 102', '商品号都是 1', '都叫笔记本'],
    examples: [{ label: '查订单明细', lines: [
      ['SELECT o.id, p.name, o.quantity', '取订单号、商品名和每笔购买数量。点号左边是表的简称，右边是列名。'],
      ['FROM orders AS o', '从订单出发，暂时把订单表叫 o。'],
      ['JOIN products AS p', '让商品表也参与查询，简称 p。'],
      ['ON o.product_id = p.id', '只配对商品号相同的行。这里的等号两边分别来自两张表。'],
      ['ORDER BY o.id;', '按订单编号从小到大输出。'],
    ], note: '两行都出现笔记本，因为两次买的商品相同。订单号和购买数量仍然各自保留。' }],
    detail: '这里用的是内连接，只保留配对成功的行。假如误用订单号 101 去配商品号 1，就找不到这条关联。要列出包括无订单商品在内的所有商品，可从商品表出发，用 LEFT JOIN 保留左边的每件商品。',
  },
  backend: {
    title: '后端怎样把一行数据交给网页',
    intro: '顾客点开商品 1，浏览器发出 GET /products/1。后端读出路径里的 1，交给数据库查。下面演示数据库这一步，使用和项目查询相同的列。',
    flow: ['网页传编号', '数据库回一行', '后端整理响应'],
    examples: [{ label: '读取 1 号商品', lines: [
      ['SELECT id, name, stock', '取出编号、名称和库存，顺序和 Go 接收结果的顺序一致。'],
      ['FROM products', '在商品表查询。'],
      ['WHERE id = 1;', '示例直接写 1，服务代码会把编号单独作为参数传入。'],
    ], note: '示例返回一行。后端把三个值放进商品对象，再按 JSON 格式发给前端。网页取出 stock，显示“还剩 5 本”。' }],
    detail: 'Go 入门版在内存查，进阶版在缓存没找到时才查 PostgreSQL。Java 的 Spring 版用 MySQL。下面的代码说明这两种项目如何接收结果，浏览器演示实际用的是 SQLite。',
  },
};
