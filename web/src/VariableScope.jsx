import { useState } from 'react';

// 三个时刻对应同一次运行中的顺序。切换时回看该时刻，不会重复扣库存。
const moments = [
  ['声明', 'var sold int', '0', '5', 'sold 是 main 里的局部变量。只声明整数还没赋值时，它从 0 开始。函数外的 var stock = 5 在包初始化时就有值。'],
  ['预览', 'stock := stock - sold', '3', '5', 'main 把购买量设为 2。preview 先读右边的 5，再用 := 在函数里新建一个同名 stock。离开 preview 后，report 读到的包级库存仍然是 5。'],
  ['确认', 'stock = stock - sold', '3', '3', 'confirm 里没有同名局部变量。= 找到已有的包级 stock，把 5 减 2 后的 3 写回去。report 再次读取它，才会看到 3。'],
];

export default function VariableScope({ url }) {
  const [index, setIndex] = useState(1);
  const [, line, local, shared, explanation] = moments[index];
  return <section className="scope-lab">
    <h2>函数里算出 3，为什么外面仍是 5？</h2>
    <p>作用域决定在哪段代码里能用一个名字。同一个名字 <code>stock</code>，在不同函数里可能指向不同变量。</p>
    <div className="scene-steps" role="group" aria-label="观察变量作用域">
      {moments.map(([label], i) => <button key={label} type="button" onClick={() => setIndex(i)}
        aria-pressed={i === index}>{label}</button>)}
    </div>
    <div aria-live="polite" aria-atomic="true">
      <pre><code>{line}</code></pre>
      <div className="scope-values">
        <div>{index === 0 ? 'main 里的 sold' : index === 1 ? 'preview 里的 stock' : 'confirm 读到的 stock'}<strong>{local}</strong></div>
        <div>包级 stock<strong>{shared}</strong></div>
      </div>
      <p>{explanation}</p>
    </div>
    <details className="language-run">
      <summary>var、:= 和 = 分别什么时候用？</summary>
      <p><code>var</code> 声明变量，包里和函数内都能用。写成 <code>var name string</code> 时初始值为空字符串。把多条声明写在 <code>var ( … )</code> 里便于一起阅读。</p>
      <p><code>:=</code> 用在函数内，左边至少要有一个当前代码块中新声明的非空白变量。例如 <code>price, sold := 10, 2</code> 一次给出两个值。</p>
      <p><code>=</code> 给已声明的变量赋值。函数外不能单独放一行 <code>fmt.Println(...)</code>，可以写进 main 或其他函数。包级变量在这里仅用于讲解作用域。</p>
      <pre><code>(cd go &amp;&amp; go run ./cmd/variable-scope)</code></pre>
      <p>在教材仓库根目录运行。先看两行「包里看到」，预览后是 5，确认后才是 3。</p>
      <a className="subtle-link" href={url}>读完整的变量示例 ↗</a>
    </details>
  </section>;
}
