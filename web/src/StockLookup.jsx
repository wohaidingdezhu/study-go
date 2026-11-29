import { useState } from 'react';

// 两门语言用同一张商品表。网页只练习预测返回值，真正的函数由本机测试执行。
const lessons = {
  Go: {
    language: 'go', file: 'go/stock.go', version: 'go version', requirement: 'Go 1.22 或更高版本',
    example: '5, true', soldOut: '0, true', missing: '0, false',
    meaning: '第一个值是数量，第二个值表示是否找到了编号。true 表示找到了，false 表示没找到。',
    hint: '用 stock, exists := stockByID[productID] 一次取出数量和存在标记，再把两个值一起返回。',
    failure: '商品 1 得到 (0, false)，预期 (5, true)', success: '结尾有单独一行 PASS，下一行以 ok 开头',
  },
  Java: {
    language: 'java', file: 'java/StockLookup.java', version: 'javac -version', requirement: 'JDK 21 或更高版本',
    example: 'OptionalInt.of(5)', soldOut: 'OptionalInt.of(0)', missing: 'OptionalInt.empty()',
    meaning: 'OptionalInt 可以装一个整数，也可以留空。of(5) 表示装着 5，empty() 表示没有查到值。',
    hint: '用 Integer stock = stockById.get(productId); 取值。只有 stock 为 null 时才返回空，否则把查到的整数放进 OptionalInt。',
    failure: '商品 1 应返回库存 5，实际为 OptionalInt.empty', success: '结尾显示「库存查询用例通过」',
  },
};

function Prediction({ lesson }) {
  const [missing, setMissing] = useState(false);
  const [choice, setChoice] = useState('');
  const expected = missing ? lesson.missing : lesson.soldOut;
  const correct = choice === expected;
  return <>
    <p>函数可以接收一个商品编号，再把查询结果交回来。例如，传入 1 号，得到 <code>{lesson.example}</code>。{lesson.meaning}</p>
    <h3>{missing ? '再查 999 号。表里没有这一行，应该返回什么？' : '现在查 2 号。表里有这一行，库存是 0，应该返回什么？'}</h3>
    <div className="actions">{[lesson.soldOut, lesson.missing].map(value =>
      <button type="button" key={value} className="btn" aria-pressed={choice === value}
        onClick={() => setChoice(value)}><code>{value}</code></button>)}</div>
    <p className="feedback" role="status">{choice && (correct
      ? missing ? '对。查不到编号，后台就能告诉顾客「没有这件商品」。' : '对。2 号商品仍能查到，可以告诉顾客「已经卖完」。'
      : missing ? '这个结果表示查到了库存为 0 的商品。再找找哪个选项表示没有这行。' : '我们能找到 2 号这一行。再找找哪个选项保留了数量 0。')}</p>
    {correct && !missing && <button type="button" className="btn" onClick={() => { setMissing(true); setChoice(''); }}>再试一个查不到的编号 →</button>}
  </>;
}

export default function StockLookup({ guideURL }) {
  const [language, setLanguage] = useState('Go');
  const lesson = lessons[language];
  const path = 'exercises/stock-lookup/' + lesson.file;
  return <>
    <section className="panel lesson-panel">
      <h2>先猜结果，再动手写函数</h2>
      <p>沿用刚才的商品表。两门语言都刚开始学的话，先跟着 Go 做一遍，再切到 Java 试同一道题。</p>
      <div className="actions" role="group" aria-label="选择练习语言">{Object.keys(lessons).map(name =>
        <button type="button" className="btn" key={name} aria-pressed={name === language} onClick={() => setLanguage(name)}>{name}</button>)}</div>
      <Prediction key={language} lesson={lesson} />
    </section>
    <section className="panel lesson-panel stock-instructions"><h2>在自己的电脑上写一遍 · {language}</h2>
      <details><summary>第一次在电脑上做练习？</summary>
        <p>如果还没有项目，从<a href="https://github.com/wohaidingdezhu/study-go">项目仓库</a>下载并解压（Code → Download ZIP）。用编辑器打开项目文件夹，再打开它的终端。在这里输入 <code>ls</code>，应当能看到 <code>scripts</code> 和 <code>exercises</code> 两个目录。</p>
        <p>输入 <code>{lesson.version}</code>，确认装有 {lesson.requirement}。如果提示找不到命令，可以先看<a href={guideURL('README.md', '检查学习环境')}>环境准备说明</a>。</p>
      </details>
      <ol><li>在项目文件夹的终端运行这条命令，让测试用三个编号调用你的函数。
        <pre><code>bash scripts/check-exercise.sh stock-lookup {lesson.language}</code></pre></li>
        <li>初次运行会看到「{lesson.failure}」。这是测试指出的第一个差别：练习文件暂时对所有编号都回答「没找到」。</li>
        <li>在编辑器打开 <code>{path}</code>，找到 <code>TODO</code>，补上查询并保存。<a href={guideURL(path)} target="_blank" rel="noopener">在新标签页预览这个文件</a>
          <details><summary>卡住了？看一条提示</summary><p>{lesson.hint}</p></details></li>
        <li>再运行同一条命令。{lesson.success}，就说明有货、卖完、没找到这三个例子都通过了。</li></ol>
    </section>
  </>;
}
