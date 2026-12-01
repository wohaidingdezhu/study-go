import { useEffect, useRef, useState } from 'react';

// 这里只显示已提交的记录。回看某一步时，读的是当时的快照。
const beforePurchase = { stock: 5, orders: 0, notifications: 0 };
const afterPurchase = { stock: 4, orders: 1, notifications: 0 };
const afterNotification = { ...afterPurchase, notifications: 1 };

// 按一次成功购买的时间线逐帧展示。为方便观察，示例让通知服务稍晚才领取消息。
const scenes = [
  {
    title: '顾客先看商品', action: '查看笔记本', records: beforePurchase,
    body: '店里有 5 本笔记本。你点开商品时，网页还不知道剩几本，需要问商店的后台。',
    trace: '浏览器 → 商品查询接口', evidence: '这次要查 1 号商品，顾客还没有点购买。',
  },
  {
    title: '后台找到了库存', action: '购买 1 本', records: beforePurchase,
    body: '浏览器用 GET 表示“读取”，用 /products/1 指明商品。后台按这两个信息找到处理查询的函数。这次缓存里没有记录，函数就去商品表找编号 1，把库存 5 返回给浏览器。',
    trace: 'Go 查询函数 → 缓存 → 商品表 → 浏览器', evidence: '网页收到 200（查到了），显示“还剩 5 本”。库存仍是 5。',
  },
  {
    title: '订单服务收到购买请求', action: '保存这笔购买', records: beforePurchase, tryRollback: true,
    body: '网页发出 POST /orders，告诉后台“买 1 号商品，数量 1”。服务检查输入，例如数量必须是正整数。网页还为这次购买带上一个标记 A，方便超时后认出同一次重试。',
    trace: '浏览器 → 下单接口 → 检查输入', evidence: '请求已到达。此时仅凭点击按钮，还不能说购买成功。',
  },
  {
    title: '数据库把三处变化一起保存', action: '查看网页收到的答复', records: afterPurchase,
    body: '后台建立订单，确认库存够用并扣掉一本，再记下“这笔订单需要通知”。数据库把三项改动一起提交，这叫事务。假如库存不够，本次订单也会一起撤销。',
    trace: '订单服务 → PostgreSQL（保存记录的数据库）', evidence: '订单库给这笔购买分配了编号，本例用 101。还有一条待发送事件，记着“订单 101 已创建”。这时网页还没收到答复。',
  },
  {
    title: '网页看到下单成功', delivery: 'pending', action: '把待发送事件交给队列', records: afterPurchase,
    body: '提交后，后台尝试清掉旧库存缓存，再回复 201，意思是新订单已创建。网页可以显示订单号。发送通知的程序可以稍后处理，所以顾客不用守在按钮前等待。',
    trace: '订单服务 → 浏览器', evidence: '网页收到了 201 和订单号 101。以后可以拿 101 查询这笔购买。此刻通知服务还没处理消息。',
  },
  {
    title: '消息先在队列里等', delivery: 'queued', action: '启动通知服务，领取消息', records: afterPurchase, waiting: true,
    body: '负责转发的程序读到那条事件，发给 RabbitMQ。可以先把队列理解成待办列表：订单服务把消息交过来，通知服务有空再取。这种分开完成的方式叫异步。',
    trace: '待发送事件 → 转发程序 → RabbitMQ（消息队列）', evidence: '队列已收到消息。消费者暂时停着，通知库依然是 0 条。',
  },
  {
    title: '通知服务留下处理记录', delivery: 'processed', records: afterNotification, body: 'Java 通知服务取到消息，先在通知库中写下一条记录，再告诉队列“处理好了”。记录里的订单号指向哪一笔购买，事件号用来认出是哪一次消息。',
    trace: 'RabbitMQ → Java 通知服务 → 通知库 → 确认处理', evidence: '通知记录指向订单 101。现在能用同一个订单号对上购买和通知。',
  },
];

function RollbackExercise({ onRetry }) {
  const [prediction, setPrediction] = useState(null);
  return <section className="journey-experiment"><h3>假设最后一步保存失败</h3>
    <p>原本有 5 本。后台已经在同一次事务里试着写订单、扣一本，现在写“待通知”记录失败。结束这次事务后，另一位顾客来查，能看到几本？</p>
    <div className="actions">{[4, 5].map((count) => <button key={count} className="btn"
      aria-pressed={prediction === count} onClick={() => setPrediction(count)}>{count} 本</button>)}</div>
    <p className="feedback" role="status">{prediction === 4 ? '扣一本是这次事务中暂时的变化。最后一步失败，数据库会撤销前面的两步。再推算一次。'
      : prediction === 5 ? '答对了。回滚后，仍有 5 本、0 笔订单、0 条待发送事件。顾客可以重新尝试购买。' : ''}</p>
    <button className="btn primary" onClick={onRetry}>再试一次，让三项都保存成功 →</button>
  </section>;
}

// 三次查看都追踪订单 101 的同一条事件。这里的队列数字只描述该消息在模拟中的状态。
function DeliveryEvidence({ delivery }) {
  const [source, setSource] = useState('');
  const pending = delivery === 'pending';
  const queued = delivery === 'queued';
  const records = {
    outbox: {
      label: '查订单库的发件记录',
      result: pending ? '订单 101 · 事件 37 · 发布时间为空' : '订单 101 · 事件 37 · 已填写发布时间',
      meaning: pending ? '订单和待发事件已经一起保存。发布时间为空，说明转发程序还没有记下发布成功。'
        : '转发程序已经记下发布成功。要知道通知是否写好，还要用事件号去通知库查。',
    },
    queue: {
      label: '查消息队列',
      result: queued ? '事件 37 · 有 1 条消息等着领取' : '事件 37 · 等待领取的消息为 0 条',
      meaning: pending ? '在这个模拟中，转发程序还没发送这条事件。可以查订单库，看看发件记录是否已经保存。'
        : queued ? '消息已经到队列，通知服务还没领取。启动通知服务后，再查通知库。'
          : '消息已经处理并确认。只看等待数为 0 无法判断处理结果，可以再查通知库核对。',
    },
    notification: {
      label: '查通知库',
      result: delivery === 'processed' ? '查到 1 行 · 事件 37 · 订单 101' : '按事件 37 查询 · 查到 0 行',
      meaning: delivery === 'processed' ? '事件号和订单号都对上了。这一行证明通知服务已经保存了这次处理结果。'
        : '此刻还没有这次事件的通知记录。去查发件记录和消息队列，可以继续找它停在哪一步。',
    },
  };
  const record = records[source];
  return <details className="journey-experiment"><summary>动手查：订单 101 的通知走到哪了？</summary>
    <p>这次购买的订单号是 101，“订单已创建”这件事的事件号是 37。选一处查看当前步骤的模拟记录，再换一处核对。</p>
    <div className="actions">{Object.entries(records).map(([id, item]) =>
      <button key={id} className="btn" aria-pressed={id === source} onClick={() => setSource(id)}>{item.label}</button>)}</div>
    <div role="status">{record && <div className="product-reply"><strong>{record.result}</strong><p>{record.meaning}</p></div>}</div>
  </details>;
}

export default function OrderJourney() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState('');
  const [showFailure, setShowFailure] = useState(false);
  const heading = useRef(null);
  const previousIndex = useRef(index);
  const scene = scenes[index];
  useEffect(() => {
    if (previousIndex.current !== index) heading.current?.focus();
    previousIndex.current = index;
  }, [index]);
  function goTo(step) {
    setIndex(step);
    setShowFailure(false);
    setChoice('');
  }
  return <section className="panel lesson-panel">
    <p>网页模拟 · 第 {index + 1} 步，共 {scenes.length} 步</p>
    <h2 tabIndex={-1} ref={heading}>{scene.title}</h2>
    <dl className="journey-records" aria-label="这一步已保存的记录">
      <div><dt>商品库存</dt><dd>{scene.records.stock} 本</dd></div>
      <div><dt>订单记录</dt><dd>{scene.records.orders} 笔</dd></div>
      <div><dt>通知记录</dt><dd>{scene.records.notifications} 条</dd></div>
    </dl>
    <p>{scene.body}</p>
    <div className="product-reply" aria-live="polite"><span>{scene.trace}</span><strong>{scene.evidence}</strong></div>
    {scene.delivery && <DeliveryEvidence key={scene.delivery} delivery={scene.delivery} />}
    {scene.waiting && <div><h3>通知还没到，订单需要再下一遍吗？</h3>
      <div className="actions">{['再买一次', '让通知服务继续处理'].map((answer) =>
        <button className="btn" key={answer} aria-pressed={answer === choice} onClick={() => setChoice(answer)}>{answer}</button>)}</div>
      <p className="feedback" role="status">{choice && (choice === '再买一次' ? '看一眼上方的订单记录。101 已经保存，重新购买可能会再扣一本。'
        : '对。队列里已有这笔订单的消息。启动通知服务后，看看三个数字中哪一个会变。')}</p>
    </div>}
    {showFailure ? <RollbackExercise onRetry={() => goTo(index + 1)} /> : scene.action ? <div className="actions">
      <button className="btn primary" onClick={() => goTo(index + 1)}>{scene.action} →</button>
      {scene.tryRollback && <button className="btn" onClick={() => setShowFailure(true)}>试试最后一步保存失败</button>}</div> :
      <div><h3>同一条消息又到了</h3><p>通知已经写好，队列却没收到“处理好了”的答复，又送来事件号相同的消息。这次处理完，通知库里一共有几条记录？</p>
        <div className="actions">{['仍有 1 条', '变成 2 条'].map((answer) =>
          <button className="btn" key={answer} aria-pressed={answer === choice} onClick={() => setChoice(answer)}>{answer}</button>)}</div>
        <p role="status" className="feedback">{choice && (choice === '变成 2 条' ? '消息确实送了两次。通知表会用事件号检查是否已经记过，再想想最后有几条。' : '对。Java 服务写通知时，数据库发现相同事件号已经存在，就跳过这次插入。这样重送后仍只有一条通知。')}</p>
        {choice === '仍有 1 条' && <details className="concept-code"><summary>看看代码里怎样认出同一条消息</summary>
          <p>这是 Java 通知服务交给数据库执行的 SQL。第一个问号填事件号，第二个填订单号。</p>
          <pre><code>{'-- 尝试为这个事件记一条通知。\nINSERT INTO order_notifications (event_id, order_id)\nVALUES (?, ?)\n-- 遇到已有的事件号，保留原记录。\nON CONFLICT (event_id) DO NOTHING'}</code></pre>
        </details>}
        {choice === '仍有 1 条' && <a className="subtle-link" href="#/order-retry">接着试：顾客没收到订单号，又点了一次购买 →</a>}
      </div>}
    {index > 0 && <div className="actions"><button className="btn" onClick={() => goTo(index - 1)}>回看上一步</button>
      {!scene.action && <button className="btn" onClick={() => goTo(0)}>从头再走一遍</button>}</div>}
  </section>;
}
