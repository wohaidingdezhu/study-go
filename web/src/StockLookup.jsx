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

// 同一项在两种语言中保持选中，方便对照同一张表、同一个编号和返回值。
const signatureParts = [
  { label: '函数名', Go: 'LookupStock', Java: 'lookupStock',
    goText: 'func 声明一个函数。LookupStock 是它的名字，调用时用这个名字找到它。',
    javaText: 'lookupStock 是方法名。static 表示可以直接通过类名调用它，例如 StockLookup.lookupStock(库存表, 编号)。' },
  { label: '库存表', Go: 'stockByID map[int]int', Java: 'Map<Integer, Integer> stockById',
    goText: 'stockByID 是参数名。map[int]int 把一个整数编号对应到一个整数库存。方括号里是编号的类型，后面是库存的类型。',
    javaText: 'stockById 是参数名。Map 的第一个 Integer 表示编号，第二个表示库存。Integer 是整数的对象类型，可以写在尖括号里。' },
  { label: '商品编号', Go: 'productID int', Java: 'int productId',
    goText: 'productID 是本次要查的编号，int 表示整数。调用时传入 2，就去库存表里找 2 号。',
    javaText: 'int 表示整数，后面的 productId 是参数名。调用时传入 2，就去库存表里找 2 号。' },
  { label: '返回值', Go: '(int, bool)', Java: 'OptionalInt',
    goText: '末尾括号列出两个返回值的类型：int 是库存数量，bool 是是否找到商品。读数量之前，先看是否找到了编号。',
    javaText: '方法名前面写返回类型。OptionalInt 可以装着一个整数，也可以为空；装着 0 表示找到了一个库存为 0 的商品。' },
];

function SignatureReader({ language }) {
  const [selected, setSelected] = useState(0);
  const part = signatureParts[selected];
  const signature = language === 'Go'
    ? 'func LookupStock(stockByID map[int]int, productID int) (int, bool)'
    : 'static OptionalInt lookupStock(Map<Integer, Integer> stockById, int productId)';
  return <details className="course-stage"><summary>第一次读函数？拆开看这一行</summary>
    <pre><code>{signature}</code></pre>
    <div className="actions" role="group" aria-label="选择函数声明的一部分">{signatureParts.map((item, index) =>
      <button className="btn" type="button" key={item.label} aria-pressed={index === selected}
        onClick={() => setSelected(index)}>{item.label}</button>)}</div>
    <div className="product-reply" role="status"><code>{part[language]}</code><p>{language === 'Go' ? part.goText : part.javaText}</p></div>
  </details>;
}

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
      <SignatureReader language={language} />
      <Prediction key={language} lesson={lesson} />
    </section>
    <section className="panel lesson-panel stock-instructions"><h2>在自己的电脑上写一遍 · {language}</h2>
      <details><summary>第一次在电脑上做练习？</summary>
        <p>如果还没有项目，从<a href="https://github.com/wohaidingdezhu/study-go">项目仓库</a>下载并解压（Code → Download ZIP）。用编辑器打开项目文件夹，再打开它的终端。在这里输入 <code>ls</code>，应当能看到 <code>scripts</code> 和 <code>exercises</code> 两个目录。</p>
        <p>输入 <code>{lesson.version}</code>，确认装有 {lesson.requirement}。如果提示找不到命令，可以先看<a href={guideURL('README.md', '检查学习环境')}>环境准备说明</a>。</p>
      </details>
      <ol><li>在项目文件夹的终端运行这条命令，让测试传入库存表和商品编号，调用你的函数。
        <pre><code>bash scripts/check-exercise.sh stock-lookup {lesson.language}</code></pre></li>
        <li>初次运行会看到「{lesson.failure}」。这是测试指出的第一个差别：练习文件暂时对所有编号都回答「没找到」。</li>
        <li>在编辑器打开 <code>{path}</code>，找到 <code>TODO</code>，补上查询并保存。<a href={guideURL(path)} target="_blank" rel="noopener">在新标签页预览这个文件</a>
          <details><summary>卡住了？看一条提示</summary><p>{lesson.hint}</p></details></li>
        <li>再运行同一条命令。{lesson.success}，说明这些用例都通过了。最后一个用例仍查 2 号，但传入一张只有 1 号商品的表。先想一想，为什么这次应该返回「没找到」？</li></ol>
    </section>
  </>;
}
