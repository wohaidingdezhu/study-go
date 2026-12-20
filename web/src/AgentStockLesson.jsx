import { StockReplay, StockRunCheck } from './StockReplay.jsx';
import ConceptQuestion from './ConceptQuestion.jsx';

// 和 Go 练习共用同一组商品编号，让学员能把自己的预测与终端结果直接对照。
const stockQuestion = {
  question: '库存表里，1 号有 5 本，2 号有 0 本。表里只有这两行。店员先问 2 号，再问 999 号，助手应该怎样回答？',
  choices: ['两次都说库存 0 本', '2 号卖光了，999 号查不到', '两次都说查不到商品'],
  correct: '2 号卖光了，999 号查不到',
  hint: '想象你用手指在表里找编号。哪一次能指到具体的一行？',
  answer: '2 号有一行记录，可以引用 stock-2。999 号没有对应的行，助手应说明查不到，引用为空。',
};

export default function AgentStockLesson({ guideLinks }) {
  return <>
    <section className="panel lesson-panel"><h2>先替助手查一次库存表</h2>
      <p>昨天你核对了助手的回答有没有依据。今天你来写产生依据的工具。它收到商品编号，查库存，再把找到的记录交给助手。</p>
      <ConceptQuestion title="预测两次查询的结果" lesson={stockQuestion} />
    </section>
    <StockReplay />
    <section className="panel lesson-panel"><h2>在你的电脑上写这个工具</h2>
      <details className="course-stage"><summary>第一次打开项目或用终端？从这里开始</summary>
        <p>终端是输入命令、查看程序输出的窗口。用编辑器打开电脑上的 study-go 文件夹，再打开编辑器的终端。若还没有项目，可以从仓库页选择 Code → Download ZIP，解压后打开包含 README.md 和 labs 的那一层文件夹。</p>
        <a href="https://github.com/wohaidingdezhu/study-go" target="_blank" rel="noopener">打开项目仓库（新标签页）</a>
        <p>在终端输入 <code>go version</code> 并回车。看到 go1.26 或更高版本就可以开始。若找不到 go 命令或版本过低，按安装说明装好 Go，再重新打开终端检查一次。</p>
        <a href="https://go.dev/doc/install" target="_blank" rel="noopener">Go 安装说明（新标签页）</a>
      </details>
      <h3>1. 跑一次起步代码</h3>
      <p>从项目顶层开始，依次输入下面两行。第一行进入 Go 模块目录，第二行运行库存练习的测试。首次运行可能要等待依赖下载。</p>
      <pre><code>{'cd labs/stack\ngo test -tags practice -v ./cmd/agent-stock-lab'}</code></pre>
      <p>在输出中找四个用例名。刚开始「有货」「卖光」显示 FAIL，「查无商品」「原功能」显示 PASS。看到这个组合，说明环境已能运行，可以开始改代码。</p>
      <details className="course-stage"><summary>没有看到这四个用例？</summary>
        <p>若 cd 提示目录不存在，从编辑器重新打开包含 labs 的项目顶层再试。若 Go 提示找不到 go.mod，确认当前目录是 labs/stack。若输出只有 [no test files]，检查命令里有没有 -tags practice。</p>
      </details>
      <h3>2. 改一个函数</h3>
      <p>用编辑器打开本机的 <code>labs/stack/cmd/agent-stock-lab/stock.go</code>，找到 <code>lookupStock</code> 的 TODO。Go 的 map 可以按编号查表。读 <code>count, found := inventory[id]</code> 时，count 表示数量，found 表示这一行是否存在。先用 found 决定要不要返回依据，再写入数量。遇到语法困难可以打开下面的练习说明，翻到「卡住时对照」。</p>
      {guideLinks}
      <h3>3. 核对助手实际拿到的依据</h3>
      <p>保存文件，留在刚才的终端运行下面三行。确认四项都显示 PASS，再找两次输出里的 citations（回答引用的记录编号）。2 号应包含 stock-2，999 号应为空。</p>
      <pre><code>{'go test -tags practice -v ./cmd/agent-stock-lab\ngo run ./cmd/agent-stock-lab "库存 2"\ngo run ./cmd/agent-stock-lab "库存 999"'}</code></pre>
      <StockRunCheck />
      <details className="course-stage"><summary>改完代码出现英文报错？先看这三种</summary>
        <p><code>undefined: fmt</code> 表示使用了 fmt 包却没有导入。把 <code>"fmt"</code> 加到文件开头的 import 括号里。</p>
        <p><code>declared and not used: found</code> 表示取出了存在标记却没有使用。检查 if 里判断的是哪个变量。</p>
        <p><code>FAIL: TestShopAssistant/卖光</code> 表示代码能运行，但 2 号的结果不符。对照上面的回放，检查返回的依据里有没有 stock-2。</p>
      </details>
      <p>最后，自己往 inventory 加一行新商品。换成这个编号再问一次，把你的预测和实际引用写在下方。</p>
    </section>
  </>;
}
