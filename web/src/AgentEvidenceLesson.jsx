// 同一份资料、同一个引用编号，每次只换一句答复，对照前提和结论。
const examples = [
  {
    claim: '主数据库还能工作时，缓存掉线了，商店会转去主数据库查商品。',
    label: '原文支持',
    answer: '这句话保留了数据库可用的前提，也准确说出了回源的动作。',
  },
  {
    claim: '即使 PostgreSQL 可用，Redis 下线后商品查询也一定失败。',
    label: '与原文矛盾',
    answer: '在同一个前提下，手册说还能从数据库查询，“一定失败”把结论写反了。',
  },
  {
    claim: 'PostgreSQL 可用时，回源查询一定在 100 毫秒内完成。',
    label: '资料不足',
    answer: '手册说明去哪里查，没有给出耗时数据或保证。要判断速度，还需要测量或明确的服务承诺。',
  },
];

export default function AgentEvidenceLesson({ guideURL }) {
  return <section className="panel lesson-panel">
    <h2>这个回答，手册真的支持吗？</h2>
    <p>店员问「缓存掉线后，商品还能查吗？」助手查到了一条手册。Redis 是这里的缓存，PostgreSQL 是主数据库；“回源”就是回到主数据库读取商品。</p>
    <div className="product-reply"><strong>工具返回的手册节选</strong><p>“PostgreSQL 可用时，商品读取会回源。”</p><small>资料编号 <code>cache-fallback</code></small></div>
    <figure className="book-diagram">
      <figcaption>同一条引用，三种不同的说法</figcaption>
      <div className="claim-map">{examples.map(example =>
        <div key={example.label}>
          <strong>{example.label}</strong>
          <blockquote>{example.claim}</blockquote>
          <span>{example.answer}</span>
        </div>)}</div>
    </figure>
    <p>三句答复都能附上同一个手册编号。核对时要看原文说了什么条件、支持什么结论。编号只能帮我们找到原文。</p>
    <details><summary>怎样用 Go 复核？</summary><p>在项目根目录运行下面的命令。观察“只换结论”和“只加耗时承诺”两轮：固定评估能核对引用编号；请再用手册原文核对每句话。</p>
      <pre><code>(cd labs/stack &amp;&amp; go run ./cmd/agent-evidence-lab)</code></pre>
      <a href={guideURL('labs/stack/cmd/agent-evidence-lab/main.go')}>读带注释的实验代码 →</a>
    </details>
  </section>;
}
