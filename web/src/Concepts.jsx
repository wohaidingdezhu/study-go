import { useEffect, useState } from 'react';

// 概念页按阅读顺序组织。图中的三格分别呈现一次操作的起点、变化和结果。
const lessons = [
  {
    id: 'backend', chapter: 'request', section: '地址和进程', name: '前端与后端', title: '网页上的库存，是谁查出来的？',
    text: '你能看到的商品名称和购买按钮由前端展示。点击商品后，浏览器发出查询。负责接收查询、读取库存并把结果发回来的程序，就是这家店的后端。',
    diagram: [['浏览器', '问：1 号商品还有几本？'], ['商店后台', '找到商品记录，读出 5 本'], ['浏览器', '把“还剩 5 本”显示出来']],
    choices: ["库存会变成 50 本", "库存还是 5 本"], correct: "库存还是 5 本",
    hint: "看看图中谁保存了商品记录。只把浏览器里的字改掉，后台收到过购买或补货请求吗？",
    question: '有人在自己的页面上把“5 本”改成“50 本”，店里就多出 45 本了吗？',
    answer: '库存仍是 5 本。改动只发生在这个人的页面上，店里的商品记录没有改变，真正下单时后台还要核对库存。',
    task: 'read-product', practice: '查一件商品',
  },
  {
    id: 'port', chapter: 'request', section: '地址和进程', name: '服务与端口', title: '同一台电脑，怎么找到卖文具的程序？',
    text: '服务是持续运行、等待别人来请求的程序。一台电脑可以同时运行多个服务。地址里的端口告诉浏览器，这次要连的是哪个入口。',
    diagram: [['这台电脑', '127.0.0.1 表示本机'], ['服务入口', '8080 是 Go 订单服务的端口'], ['要找的商品', '/products/1 表示商品 1']],
    choices: ["先检查商品服务有没有在对应端口运行", "重新填写商品名称"], correct: "先检查商品服务有没有在对应端口运行",
    hint: "连接失败发生在查询商品之前。想想工作台和商品服务是不是同一个程序。",
    question: '工作台能打开，为什么查商品仍可能连接失败？',
    answer: '工作台和商品服务各自运行、使用不同的端口。工作台能打开，只说明它自己的入口可用。可以核对商品服务是否启动、地址中的端口是否正确。',
    task: 'http', practice: '启动商品服务',
  },
  {
    id: 'api', chapter: 'request', section: '请求如何变成函数调用', name: '请求、响应与接口', title: '后台怎么知道你想查商品，还是想买一本？',
    text: '接口（API）是双方约好的调用方式。浏览器发出的信息叫请求，后台回来的信息叫响应。HTTP 是传递这些信息的约定。同一个商店用不同的方法和路径区分“查”和“买”。',
    diagram: [['请求', 'GET /products/1'], ['后台处理', '按编号查找商品 1'], ['响应', '200，带回名称和库存']],
    choices: ["到达了，服务回复没有这个商品", "没有到达，所以没有回复"], correct: "到达了，服务回复没有这个商品",
    hint: "404 就是后台回复的状态码。试着和关闭服务后连不上的情况比较。",
    question: '查 999 号商品得到了 404。这能说明请求到达服务了吗？',
    answer: '在这套本地练习中可以。服务已经收到请求并回复“没找到”。如果连服务都没连上，浏览器拿不到这条 HTTP 响应。',
    task: 'http', practice: '比较查询和下单',
  },
  {
    id: 'json', chapter: 'request', section: '一个数字如何保留业务含义', name: '读懂返回的数据', title: '商品编号是 1，为什么库存却是 5？',
    text: '后台可以用 JSON 把商品资料发给网页。冒号左边是字段名，右边是它的值。先找到你关心的字段，再读它右边的内容。',
    sample: '{ "id": 1, "name": "Notebook", "stock": 5 }',
    snippets: [
      ['Go', '// 创建 1 号商品，把库存设为 5。\nproduct := Product{ID: 1, Name: "Notebook", Stock: 5}\n// 点号用来读取这个商品的字段。\nstock := product.Stock'],
      ['Java', '// 依次传入编号、名称、库存，创建同一件商品。\nvar product = new Product(1, "Notebook", 5);\n// 这里的 Product 是 record，stock() 返回它的库存。\nint stock = product.stock();'],
    ],
    diagram: [['id · 编号', '1，表示哪件商品'], ['name · 名称', 'Notebook，表示商品叫什么'], ['stock · 库存', '5，表示还有多少件']],
    question: '如果只把 stock 的值从 5 改成 0，网页该怎样解释这份回复？',
    choices: ['同一件商品卖光了', '商品编号变成了 0'], correct: '同一件商品卖光了',
    hint: '先找到 id，它右边的 1 有变化吗？',
    answer: '编号仍然是 1，名称也没变。变化的是库存，所以网页仍然可以显示商品，只需把库存改为已售罄。',
    task: 'read-product', practice: '试着读一份回复',
  },
  {
    id: 'database', chapter: 'storage', section: '表和 SQL', name: '数据库与表', title: '数据库里的一行，能告诉你什么？',
    text: '数据库帮程序保存和查找记录。商品表里，每行是一种商品，每列记录一种信息。商品编号在本表中唯一，叫主键。后台用它找到对应的商品。',
    choices: ["两种都显示已售罄", "铅笔已售罄，橡皮没有找到"], correct: "铅笔已售罄，橡皮没有找到",
    hint: "在表里找一下铅笔和橡皮。它们都有自己的一行记录吗？",
    table: true, question: '顾客想买铅笔和橡皮。根据上面的表，分别该怎样回答？',
    answer: '铅笔能查到，库存为 0，应该显示已售罄。表里没有橡皮这一行，只能回答没有找到。两种情况都买不到，但原因不同。',
    task: 'product-table', practice: '在商品表里查库存',
  },
  {
    id: 'transaction', chapter: 'storage', section: '事务和并发', name: '事务与回滚', title: '扣了一本库存，订单却没存好，怎么办？',
    text: '下单会改好几条记录。把需要一起成功的写入放到一个事务里，可以让这些变化一起生效。全部成功就提交，中途失败就回滚，撤销这次尚未提交的改动。',
    diagram: [['开始前', '5 本，0 笔订单'], ['事务中', '尝试写订单、扣库存、记待发事件'], ['假设最后一步失败', '回滚后仍是 5 本，0 笔订单']],
    choices: ["库存 4 本，订单和待发事件各一条", "库存 4 本，只有订单"], correct: "库存 4 本，订单和待发事件各一条",
    hint: "题目说三项都已提交。回看中间那格，除了订单和库存还写了什么？",
    question: '如果三个写入都成功并提交，最后应该看到什么？',
    answer: '买一本后，库存变成 4，有一笔新订单，也有一条待发送事件。后续通知程序可以根据这条事件继续工作。',
    task: 'database', practice: '看一次事务回滚',
  },
  {
    id: 'retry', chapter: 'storage', section: '超时和幂等', name: '超时与重复下单', title: '点了购买却没收到答复，该再点一次吗？',
    text: '超时表示顾客等了太久，还不知道购买结果。商店可能已经保存订单。网页给这一次购买带上一个标记，重新询问时带上原标记和原数量，后台就能认出它。',
    diagram: [['第一次买', '用标记 A 买 1 本'], ['答复丢了', '订单已存，顾客没收到订单号'], ['原样重试', '还是 A 和 1 本，找回原订单']],
    question: '第一次其实已扣库存。用相同标记和数量再试一次，应该有几笔订单？',
    choices: ['两笔，每次请求都新建', '一笔，返回原订单号'], correct: '一笔，返回原订单号',
    hint: '标记 A 代表一次购买。两次请求描述的是同一笔，还是两笔不同的购买？',
    answer: '保留一笔订单，只扣一次库存。这种可以重复请求、业务结果保持一致的性质叫幂等。如果顾客确实要再买一本，那是一次新的购买。',
    task: 'idempotency', practice: '试一次原样重试',
  },
  {
    id: 'cache', chapter: 'storage', section: '缓存和旧读', name: '缓存', title: '一百个人看同一件商品，每次都要读库吗？',
    text: '缓存临时保存最近查到的数据。本项目用 Redis 做商品缓存。后端读到有效缓存时，可以直接回答；缓存里没有时，才去数据库查，并尝试把结果放回缓存。',
    diagram: [['第一次查询', '缓存里还没有商品 1'], ['读取数据库', '查到 5 本，暂存到缓存'], ['再次查询', '缓存有效，直接返回 5 本']],
    choices: ["页面显示 1 本就已经为我预留了", "别人可能先买走，后台扣库存时还要检查"], correct: "别人可能先买走，后台扣库存时还要检查",
    hint: "查看商品时做的是读取。想想读一次页面有没有产生一笔订单。",
    question: '页面刚显示还剩一本，为什么点击购买仍可能提示库存不足？',
    answer: '查询到购买之间，别人可能已经买走最后一本，缓存也可能暂时保留旧值。下单时数据库会按当前库存检查和扣减。',
    task: 'cache', practice: '观察缓存命中和回源',
  },
  {
    id: 'queue', chapter: 'delivery', section: '待发事件与两次确认', name: '消息队列与异步', title: '订单成功了，为什么通知可以晚一点到？',
    text: '订单保存后，转发程序把“订单已创建”的消息送入队列。队列暂存消息，通知程序稍后领取并处理。把后续工作交出去、让两边分别推进，就叫异步处理。',
    diagram: [['转发程序', '发送订单已创建的消息'], ['RabbitMQ 队列', '等通知程序领取'], ['Java 通知程序', '写通知记录，再确认处理']],
    choices: ["先追已有订单的通知", "重新购买来触发通知"], correct: "先追已有订单的通知",
    hint: "顾客已经拿到了订单号。是购买还没成功，还是后面的通知还在等待？",
    question: '通知程序暂时停了，顾客已经拿到订单号，要再下一笔单吗？',
    answer: '先按订单号查原订单，再追待发事件、队列和通知记录。已保存的订单可以等通知程序恢复后继续处理，发起新购买可能重复扣库存。',
    task: 'order-journey', practice: '追一笔订单的通知',
  },
  {
    id: 'services', chapter: 'delivery', section: '服务和事件', name: '微服务与分布式', title: '为什么接单和写通知能分别启动？',
    text: '微服务把不同业务职责交给能独立运行和部署的服务。本项目用 Go 接单，用 Java 处理通知。多个程序通过网络协作完成购买流程，就要处理分布式系统中的延迟、中断和重复消息。',
    diagram: [['订单服务', '订单库已有订单 1'], ['消息传递', '同一事件可能重复送达'], ['通知服务', '按事件编号去重，保留一条通知']],
    choices: ["能，同一台电脑保证两边同时成功", "不能，通知程序可以单独暂停"], correct: "不能，通知程序可以单独暂停",
    hint: "想象只关闭通知程序，保持订单程序运行。两份数据还会同时变化吗？",
    question: '把 Go 和 Java 两个程序都放在同一台电脑上，它们就能一起成功或一起失败吗？',
    answer: '仍可能一个运行、另一个暂停。订单和通知各自有保存进度，排查时要分别看订单库、消息和通知库。',
    task: 'order-journey', practice: '对照两个服务的进度',
  },
  {
    id: 'observability', chapter: 'delivery', section: '容器与可观测性', name: '日志、探针与排错', title: '订单还在，通知没到，先去哪查？',
    text: '跟着订单号先查订单库，再找待发事件。请求 ID 能找一次 HTTP 调用，事件号能找到这条消息在通知库里的结果。不同编号照亮不同的一段路。',
    diagram: [['订单号', '查 orders 和对应 outbox'], ['事件号', '对照发布标记和队列状态'], ['通知库', '按 event_id 找写入结果']],
    question: '看到订单 API 的存活探针回复 200，可以确认 Java 已把通知写进库了吗？',
    choices: ['可以，API 能应答', '还要按事件号查通知记录'], correct: '还要按事件号查通知记录',
    hint: '这次应答由哪个进程给出？通知由哪个进程写入？', answer: '探针只观察它所检查的服务。查通知表才能确认这个事件的处理结果。',
    task: 'reliability', practice: '用日志和探针排查',
  },
  {
    id: 'retrieval', chapter: 'agent', section: '模型和检索', name: '检索与引用', title: '手册说可能积压，就能断定这笔通知积压了吗？',
    text: '助手先从手册检索相关片段，再组织回答。手册能说明通常怎么排查。具体某笔订单发生了什么，要由订单记录、消息状态和通知表提供证据。',
    diagram: [['问题', '订单有了，通知为何没到？'], ['手册证据', '建议按事件号查消息'], ['仍需验证', '查看这笔订单实际的通知记录']],
    question: '回答引用了正确的手册编号，能说明什么？',
    choices: ['这条手册是可核对的来源', '这笔订单的队列一定有积压'], correct: '这条手册是可核对的来源',
    hint: '手册描述处理方法，里面有这笔订单的实时状态吗？', answer: '还要逐句对照原文，并用业务记录验证订单状态。',
    task: 'agent-context', practice: '比较两版检索结果',
  },
  {
    id: 'tools', chapter: 'agent', section: '工具与上下文', name: '工具与权限', title: '助手提出查手册时，查询开始了吗？',
    text: '决策模块提出工具名和参数。执行器核对版本权限、检查输入，再调用工具。返回的资料进入上下文，下一步才可以据此作答。',
    diagram: [['提出', 'tool_requested'], ['执行前检查', '工具和参数是否允许'], ['回填结果', 'tool_completed 带回资料']],
    question: '日志只有 tool_requested，还需要找哪条证据才能说明工具返回了资料？',
    choices: ['最终答案的长度', 'tool_completed 和它的返回内容'], correct: 'tool_completed 和它的返回内容',
    hint: '调用请求可能会被拒绝。找一下实际的工具结果。', answer: '查看完成事件及其中的片段；即使工具成功，检索也可能返回零条资料。',
    task: 'agent-loop', practice: '追踪一次工具调用',
  },
  {
    id: 'checkpoint', chapter: 'agent', section: '长任务与恢复', name: '检查点与租约', title: '换个工作进程，怎样从上一步继续？',
    text: '检查点保存已经提交的任务进度。租约给工作进程一段有期限的执行权。接手时更新代次，旧进程即使恢复也不能覆盖新的结果。',
    diagram: [['甲查到资料', '结果还没提交就中断'], ['乙接手', '从最近的检查点继续'], ['甲迟到', '旧代次的提交被拒绝']],
    question: '甲已查过资料却还没写检查点，乙接手后这个只读工具可能执行几次？',
    choices: ['一共可能两次', '总共只能一次'], correct: '一共可能两次',
    hint: '区分工具已经运行和运行结果已经保存。', answer: '乙只能依据持久化进度接手，可能再查一遍。带外部写入的工具还需在写入端去重。',
    task: 'agent-runtime', practice: '验证中断后的接手',
  },
  {
    id: 'evaluation', chapter: 'agent', section: '评估和发布', name: '评估与发布', title: '换一个助手版本，怎样知道它还答得对？',
    text: '固定测试问题、资料版本和预期行为，分别运行两个版本。逐题看工具有没有选对、证据从哪里来、没有资料时怎样答复，再决定能否发布。',
    diagram: [['同一题集', '保留预期引用和权限要求'], ['对照两个版本', '逐题查执行记录'], ['决定发布', '保留失败样例和版本']],
    question: '新版本通过所有手册样例，还要怎样检验它对真实订单的判断？',
    choices: ['只看回答是否流畅', '加入有实际业务证据的新样例'], correct: '加入有实际业务证据的新样例',
    hint: '现有题集里的手册能否证明某笔通知已经落库？', answer: '把问题和业务事实配对，才能验证回答是否符合这笔订单的实际状态。',
    task: 'agent-evaluation', practice: '比较发布前的评估',
  },
];

const bookmarkKey = 'study-go:concepts:last';
const passedPrefix = 'study-go:concepts:passed:';

function readBookmark() {
  try {
    const saved = localStorage.getItem(bookmarkKey);
    return lessons.some((lesson) => lesson.id === saved) ? saved : lessons[0].id;
  } catch { return lessons[0].id; }
}

function readPassed() {
  try { return new Set(lessons.filter((lesson) => localStorage.getItem(passedPrefix + lesson.id) === '1').map((lesson) => lesson.id)); }
  catch { return new Set(); }
}

function ConceptQuestion({ lesson, onCorrect }) {
  const [choice, setChoice] = useState('');
  const correct = choice === lesson.correct;
  return <section className="concept-question"><h3>用自己的判断试一次</h3><p>{lesson.question}</p>
    <div className="concept-options">{lesson.choices.map((option) =>
      <button className="btn" key={option} aria-pressed={option === choice} onClick={() => {
        setChoice(option);
        if (option === lesson.correct) onCorrect();
      }}>{option}</button>)}</div>
    <p className="feedback" role="status">{choice && (correct ? '答对了。' + lesson.answer : '再想想。' + lesson.hint)}</p>
    {!correct && <details><summary>看看解释</summary><p>{lesson.answer}</p></details>}
  </section>;
}

export default function Concepts({ topic, guideURL }) {
  const [bookmark, setBookmark] = useState(readBookmark);
  const [passed, setPassed] = useState(readPassed);
  const [storageIssue, setStorageIssue] = useState(false);
  const index = lessons.findIndex((lesson) => lesson.id === (topic || bookmark));
  const current = lessons[index];
  useEffect(() => {
    if (!current) return;
    setBookmark(current.id);
    try { localStorage.setItem(bookmarkKey, current.id); }
    catch { setStorageIssue(true); }
  }, [current]);
  useEffect(() => {
    // 每题单独保存。另一个标签页答对不同题时，两份结果都能保留。
    function sync(event) {
      if (!event.key || event.key.startsWith(passedPrefix)) setPassed(readPassed());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  if (!current) return <section className="panel"><h1>没有找到这个概念</h1><a className="btn" href="#/concepts">返回概念课</a></section>;
  function markCorrect() {
    setPassed((previous) => new Set(previous).add(current.id));
    try { localStorage.setItem(passedPrefix + current.id, '1'); }
    catch { setStorageIssue(true); }
  }
  const next = lessons[index + 1];
  const pending = lessons.find((lesson) => !passed.has(lesson.id) && lesson !== current);
  return <>
    <div className="page-head"><div><h1>概念课</h1><p>先读图，再做一道判断题。{storageIssue ? '当前浏览器无法保存阅读进度。' : '这个浏览器会记住你读到哪一课。'}</p></div>
      <a className="btn" href="#/concepts/glossary">查名词解释 →</a></div>
    <details className="panel course-stage"><summary>沿一笔订单读完整讲义</summary>
      <ol className="guide-links">
        <li><a href={guideURL('docs/concepts-request.md')}>网页上的库存是从哪里来的？</a></li>
        <li><a href={guideURL('docs/concepts-storage.md')}>两个人同时购买，后台怎样扣库存？</a></li>
        <li><a href={guideURL('docs/concepts-delivery.md')}>有了订单号，通知为什么还没到？</a></li>
        <li><a href={guideURL('docs/concepts-agent.md')}>助手说查到了，证据在哪里？</a></li>
      </ol>
    </details>
    <div className="concept-layout">
      <aside className="concept-menu panel" aria-label="概念目录"><h2>概念目录</h2>
        <p className="concept-count">已答对 {passed.size} / {lessons.length} 课</p>
        <select className="concept-picker" aria-label="选择概念课" value={current.id} onChange={(event) => { location.hash = '#/concepts/' + event.target.value; }}>
          {lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.name}{passed.has(lesson.id) ? ' · 已答对' : ''}</option>)}
        </select>
        {lessons.map((lesson) => <a key={lesson.id} href={`#/concepts/${lesson.id}`}
          aria-current={lesson === current ? 'page' : undefined}>{lesson.name}{passed.has(lesson.id) && <small aria-label="已答对"> ✓</small>}</a>)}
      </aside>
      <article key={current.id} className="panel lesson-panel concept-article"><p className="concept-count">第 {index + 1} 课 · {current.name}</p><h2>{current.title}</h2>
        <p>{current.text}</p>
        {current.sample && <pre>{current.sample}</pre>}
        {current.table ? <table className="product-table"><caption>文具店的商品表</caption>
          <thead><tr><th scope="col">商品编号</th><th scope="col">商品名称</th><th scope="col">库存</th></tr></thead>
          <tbody><tr><th scope="row">1</th><td>笔记本</td><td>5 本</td></tr><tr><th scope="row">2</th><td>铅笔</td><td>0 支</td></tr></tbody></table>
          : <ol className={current.sample ? 'concept-flow field-guide' : 'concept-flow'} aria-label={current.sample ? '三个字段的含义' : '按顺序读图'}>{current.diagram.map(([title, detail]) =>
            <li key={title + detail}><strong>{title}</strong><span>{detail}</span></li>)}</ol>}
        <p><a className="subtle-link" href={guideURL(`docs/concepts-${current.chapter}.md`, current.section.toLowerCase().replaceAll(' ', '-'))}>项目详解：{current.section} →</a></p>
        <ConceptQuestion lesson={current} onCorrect={markCorrect} />
        {current.snippets && <details className="concept-code"><summary>看看 Go 和 Java 怎么读库存</summary>
          {current.snippets.map(([language, code]) => <div key={language}><h3>{language}</h3><pre><code>{code}</code></pre></div>)}
        </details>}
        <div className="actions">{next && <a className="btn primary" href={`#/concepts/${next.id}`}>下一课：{next.name} →</a>}
          {!next && pending && <a className="btn" href={`#/concepts/${pending.id}`}>回看待练概念：{pending.name}</a>}
          <a className="subtle-link" href={`#/tasks/${current.task}`}>{current.practice} ↗</a></div>
      </article>
    </div>
  </>;
}
