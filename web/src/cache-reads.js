// 与 Go / Java 回填实验使用相同的逻辑时钟。页面每点一次，就观察下一次查询。
export function replayReads(delayed) {
  let database = 5;
  const snapshot = database; // 甲在第 0 秒读到的整数，即使稍后写缓存也仍然是 5。
  const fill = (stock, now) => ({ stock, expiresAt: now + 20 });
  let cache = delayed ? null : fill(snapshot, 0);
  database -= 1; // 第 4 秒，乙的购买已经提交，随后删除商品缓存。
  cache = null;
  if (delayed) cache = fill(snapshot, 8);

  return [9, 21, 28].map(now => {
    const before = cache;
    const hit = before !== null && now < before.expiresAt;
    // 读取命中不会延长有效期。到期与空缓存一样，需要重新读库并回填。
    if (!hit) cache = fill(database, now);
    return { now, database, before, hit, display: cache.stock, expiresAt: cache.expiresAt };
  });
}
