import { useState } from 'react';
import ConceptQuestion from './ConceptQuestion.jsx';

// 同一份资料、同一个引用编号，每次只换一句答复，让学员判断文字是否有依据。
const choices = ['原文支持', '与原文矛盾', '资料不足'];
const examples = [
  {
    claim: '主数据库还能工作时，缓存掉线了，商店会转去主数据库查商品。',
    correct: '原文支持',
    hint: '把“主数据库还能工作”和“转去主数据库查”分别对应到手册的条件和动作。',
    answer: '这句话保留了数据库可用的前提，也准确说出了回源的动作。',
  },
  {
    claim: '即使 PostgreSQL 可用，Redis 下线后商品查询也一定失败。',
    correct: '与原文矛盾',
    hint: '两句话都假设数据库可用。手册说会去哪里查？答复却说会怎样？',
    answer: '在同一个前提下，手册说还能从数据库查询，“一定失败”把结论写反了。',
  },
  {
    claim: 'PostgreSQL 可用时，回源查询一定在 100 毫秒内完成。',
    correct: '资料不足',
    hint: '查找路径和响应时间是两个问题。手册有没有给出耗时上限？',
    answer: '手册说明去哪里查，没有给出耗时数据或保证。要判断速度，还需要测量或明确的服务承诺。',
  },
];

export default function AgentEvidenceLesson({ guideURL }) {
  const [index, setIndex] = useState(0);
  const example = examples[index];
  return <section className="panel lesson-panel">
    <h2>这个回答，手册真的支持吗？</h2>
    <p>店员问「缓存掉线后，商品还能查吗？」助手查到了一条手册。Redis 是这里的缓存，PostgreSQL 是主数据库；“回源”就是回到主数据库读取商品。</p>
    <div className="product-reply"><strong>工具返回的手册节选</strong><p>“PostgreSQL 可用时，商品读取会回源。”</p><small>资料编号 <code>cache-fallback</code></small></div>
    <p aria-live="polite"><strong>答复 {index + 1} / {examples.length}</strong>　{example.claim} <code>[cache-fallback]</code></p>
    <ConceptQuestion key={index} title="核对答复" lesson={{ ...example, choices, question: '先找出答复里的条件和结论，再选你的判断。' }}>
      {index < examples.length - 1
        ? <button className="btn primary" onClick={() => setIndex(index + 1)}>换一句答复 →</button>
        : <><p>现在合上手册，用自己的话回答店员。保留查询成功所需的前提，删掉手册无法证明的承诺。</p>
          <div className="actions"><button className="btn primary" onClick={() => {
            // 工作台用 URL 的 # 管理课程路由。只移动到本页记录框，保留当前练习。
            document.getElementById('note')?.focus();
          }}>写下我的判断</button><button className="btn" onClick={() => setIndex(0)}>再练一次</button></div></>}
    </ConceptQuestion>
    <details><summary>怎样用 Go 复核？</summary><p>在项目根目录运行下面的命令。观察“只换结论”和“只加耗时承诺”两轮：固定评估能核对引用编号；请再用手册原文核对每句话。</p>
      <pre><code>(cd labs/stack &amp;&amp; go run ./cmd/agent-evidence-lab)</code></pre>
      <a href={guideURL('labs/stack/cmd/agent-evidence-lab/main.go')}>读带注释的实验代码 →</a>
    </details>
  </section>;
}
