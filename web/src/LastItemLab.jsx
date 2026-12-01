import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';

// 两轮使用相同的初始库存和更新语句，只改变甲如何结束事务。
const waiting = {
  question: '甲把库存从 1 扣到 0，还没有提交。此时乙也执行这条扣减语句，数据库会怎样处理乙？',
  choices: ['马上告诉乙卖完了', '让乙等甲结束这次事务'],
  correct: '让乙等甲结束这次事务',
  hint: '甲还可以反悔。它正在修改这一行，乙也要写同一行。',
  answer: '甲更新商品时取得了行锁。乙要改同一行，需要等这把锁释放。',
};
const outcomes = {
  commit: {
    question: '甲提交，刚才扣掉的那一本正式卖给了甲。轮到乙检查库存，乙的 UPDATE 能改几行？',
    choices: ['0 行', '1 行'], correct: '0 行',
    hint: '把甲提交后的库存代入 stock >= 1，条件还成立吗？',
    answer: '库存已经是 0，乙的条件不成立，数据库返回 UPDATE 0。订单服务撤销乙的购买，甲买到了最后一本。',
  },
  rollback: {
    question: '从 1 本重新开始。这次甲回滚，放弃刚才的扣减。乙继续执行时能改几行？',
    choices: ['0 行', '1 行'], correct: '1 行',
    hint: '回滚会撤销甲的扣减。乙接手时，货架上还剩几本？',
    answer: '库存恢复为 1，乙扣掉一本，数据库返回 UPDATE 1。乙随后成功提交，这本归乙。',
  },
};

export default function LastItemLab({ guideURL }) {
  const [ending, setEnding] = useState('commit');
  return <section className="panel lesson-panel"><h2>只剩一本笔记本，谁买到了？</h2>
    <p>浏览器模拟。甲、乙各买一本，各自通过一个数据库连接下单。起初库存是 1，两边都请数据库执行同一句 SQL。</p>
    <pre><code>{'-- 找到 1 号商品，而且还有货时，才扣掉一本。\nUPDATE products SET stock = stock - 1\nWHERE id = 1 AND stock >= 1;'}</code></pre>
    <p>一次购买里，需要一起保存的几项改动组成一个事务。提交会保存这次改动，回滚会撤销它们。本例采用 PostgreSQL 的「读已提交」隔离级别。</p>
    <ConceptQuestion lesson={waiting} title="先猜乙会看到什么">
      <h3>换一下甲的决定</h3>
      <div className="actions" role="group" aria-label="甲如何结束事务">
        <button className="btn" aria-pressed={ending === 'commit'} onClick={() => setEnding('commit')}>甲提交</button>
        <button className="btn" aria-pressed={ending === 'rollback'} onClick={() => setEnding('rollback')}>甲回滚</button>
      </div>
      {/* 切换情境时清掉上一轮的选项，让学习者重新预测。 */}
      <ConceptQuestion key={ending} lesson={outcomes[ending]} title="预测乙能改几行">
        <p>这里的「行数」指乙改动了几条商品记录。两种结局最后都剩 0 本。想判断谁买到了，还需要知道哪笔扣减成功提交。</p>
        <details className="course-stage"><summary>Go 和 Java 怎样知道扣到了库存？</summary>
          <p>Go 用 <code>updated.RowsAffected()</code> 读出影响行数，得到 0 时返回库存不足错误，撤销刚写的订单。Java 用 <code>jdbc.update(...)</code> 取得行数，得到 0 时再查商品是否存在；商品存在但余量不足时，接口返回 409。</p>
          <a className="subtle-link" href={guideURL('docs/last-item-postgres.md')}>用两个数据库连接重做，并对照两份源码 →</a>
        </details>
        <a className="subtle-link" href="#/tasks/cache">继续：订单已经提交，刷新会看到新库存吗？ →</a>
      </ConceptQuestion>
    </ConceptQuestion>
  </section>;
}
