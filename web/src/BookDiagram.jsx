import { useState } from 'react';
import { initialProducts } from './sql-course.js';
import { journeys } from './diagram-data.js';
import './diagrams.css';

// 图标只承担形状提示，角色、数值和移动方向同时写成文字，窄屏也能读清。
const symbols = {
  browser: <><rect x="4" y="7" width="40" height="33" rx="4"/><path d="M4 16h40M10 11.5h1m4 0h1m4 0h1"/><rect x="10" y="22" width="10" height="12" rx="1"/><path d="M26 24h11m-11 7h7"/></>,
  server: <>{[6, 20, 34].map(y => <g key={y}><rect x="6" y={y} width="36" height="10" rx="3"/><path d={`M12 ${y+5}h1m5 0h1m9 0h8`}/></g>)}</>,
  database: <><path d="M7 12v24c0 9 34 9 34 0V12"/><ellipse cx="24" cy="12" rx="17" ry="7"/><path d="M7 24c0 9 34 9 34 0"/></>,
  model: <><path d="M24 14V8"/><circle cx="24" cy="6" r="2"/><rect x="5" y="14" width="38" height="27" rx="9"/><path d="M16 23v3m16-3v3m-13 7q5 3 10 0M2 24v7m44-7v7"/></>,
  tool: <path d="M42 9l-9 9-5-1-1-5 8-8a12 12 0 0 0-15 16L6 34a5 5 0 0 0 8 8l14-15A12 12 0 0 0 42 9Z"/>,
  file: <><path d="M9 4h20l10 10v30H9ZM29 4v11h10M15 23h16m-16 7h16m-16 7h10"/></>,
  port: <path d="M5 8h38v31H5zM12 16h24v11h-6v5H18v-5h-6zM18 16v5m6-5v5m6-5v5"/>,
  sign: <path d="M24 4v4m0 12v4m0 12v8M7 8h28l6 6-6 6H7ZM41 24H13l-6 6 6 6h28Z"/>,
  code: <path d="M14 13 4 24l10 11M34 13l10 11-10 11M29 6 19 42"/>,
  chip: <><rect x="9" y="9" width="30" height="30" rx="5"/><rect x="16" y="16" width="16" height="16" rx="2"/>{[15,24,33].map(n => <path key={n} d={`M${n} 4v5m0 30v5M4 ${n}h5m30 0h5`}/>)}</>,
  power: <path d="M24 3v19M15 9a18 18 0 1 0 18 0"/>,
  person: <><circle cx="24" cy="14" r="9"/><path d="M7 42a17 15 0 0 1 34 0Z"/></>,
  queue: <><path d="M4 10h40M4 38h40"/>{[4,19,34].map(x => <rect key={x} x={x} y="16" width="10" height="16" rx="2"/>)}</>,
  mail: <><rect x="4" y="9" width="40" height="30" rx="4"/><path d="M6 12l18 15 18-15M6 36l12-13m12 0 12 13"/></>,
};

function SymbolIcon({ name }) {
  return <svg className="scene-icon" viewBox="0 0 48 48" aria-hidden="true" stroke="currentColor" strokeWidth="2.4"
    strokeLinecap="round" strokeLinejoin="round" fill="none">{symbols[name]}</svg>;
}

// 按钮名称就是各步的动作。可以来回比较，无需先选答案或提交记录。
function Steps({ labels, selected, onSelect }) {
  return <div className="scene-steps" role="group" aria-label="选择图解步骤">
    {labels.map((label, i) => <button key={label} type="button" aria-pressed={selected === i}
      onClick={() => onSelect(i)}>{label}</button>)}
  </div>;
}

export function Journey({ diagram }) {
  const [index, setIndex] = useState(0);
  const { title, nodes, steps } = diagram;
  const { from, to, blocked, states, detail } = steps[index];
  return <>
    <figcaption>{title}</figcaption>
    <div className="scene-path">
      {nodes.map(([icon, name], i) => {
        const linked = i === Math.min(from, to) && from !== to;
        const active = i === from || i === to;
        return <div key={name} className={'scene-node' + (active ? ' involved' : '') + (i === to && from !== to ? ' recipient' : '')}>
          <SymbolIcon name={icon} /><strong>{name}</strong><span>{states[i]}</span>
          {i < nodes.length - 1 && <span className={'scene-wire' + (linked ? ' linked' : '') + (linked && blocked ? ' broken' : '')}
            aria-hidden="true">{linked && (blocked ? '×' : from < to ? '→' : '←')}</span>}
        </div>;
      })}
    </div>
    <Steps labels={steps.map(item => item.label)} selected={index} onSelect={setIndex} />
    <div className="scene-note" aria-live="polite" aria-atomic="true">
      <strong>{nodes[from][1]}{from !== to && (blocked ? ' 未送达 ' : ' → ') + nodes[to][1]}</strong>
      {detail}
    </div>
  </>;
}

// 逐段着色，读者不用预先认识英文缩写就能把原始数据与中文含义对上。
const parts = {
  address: [
    ['http://', '通信规则', '双方使用 HTTP 约定请求和回复的写法。'],
    ['127.0.0.1', '这台设备', '在电脑上打开，它指这台电脑。在手机上打开，它就指手机。'],
    [':8080', '服务入口', '同一台电脑能运行多个程序。这里联系监听 8080 的 Go 服务。'],
    ['/products/1', '商品路径', 'products 表示商品，1 是商品编号。改成 999 只会换商品，不会换服务。'],
  ],
  json: [
    ['"id": 1', '编号', '1 用来定位商品。如果再买一本同款笔记本，这个编号仍然是 1。'],
    ['"name": "Notebook"', '名称', '双引号里的 Notebook 是文字，页面把它显示成商品名。'],
    ['"stock": 5', '库存', '5 是剩余本数。假设成功卖出一本，再查时这个数会变成 4。'],
  ],
};

function AnnotatedText({ topic }) {
  const [selected, select] = useState(0);
  const json = topic === 'json';
  const rows = parts[topic];
  return <>
    <figcaption>{json ? '把商品数据一行行读出来' : '把网址拆成四段'}</figcaption>
    <code className={'scene-code' + (json ? ' json-lines' : '')}>
      {json && '{'}
      {rows.map(([text], i) => <span key={text} className={selected === i ? 'highlight' : ''}>
        {text}{json && i < rows.length - 1 ? ',' : ''}</span>)}
      {json && '}'}
    </code>
    <Steps labels={rows.map(row => row[1])} selected={selected} onSelect={select} />
    <div className="scene-note" aria-live="polite"><strong>{rows[selected][0]}</strong>{rows[selected][2]}</div>
  </>;
}

function StockVariable({ java }) {
  const [index, select] = useState(0);
  const count = index === 2 ? 4 : 5;
  const lines = [
    [java ? 'int stock = 5;' : 'stock := 5', java ? 'int 说明这里放整数，stock 是库存的名字。把 5 放进去，分号表示这条语句结束。' : '先给库存起名 stock，把 5 放进去。此时有五本笔记本。'],
    ['stock - 1 → 4', '先算右边的减法，得到临时结果 4。还没写回，原来的 stock 仍然是 5。'],
    [java ? 'stock = 4;' : 'stock = 4', '把算出的结果写回原来的位置。变量名还是 stock，里面的数已经变成 4。'],
  ];
  return <>
    <figcaption>卖掉一本，库存变量怎么变？</figcaption>
    <div className="stock-expression"><code>
      {index === 0 ? <>{java ? 'int stock = ' : 'stock := '}<mark className="active">5</mark></>
        : <><mark className={index === 2 ? 'active' : ''}>stock</mark> = <mark className={index === 1 ? 'active' : ''}>stock - 1</mark></>}
      {java && ';'}
    </code></div>
    <div className="scene-shelf" aria-hidden="true">{[1,2,3,4,5].map(number =>
      <span className={number > count ? 'sold' : ''} key={number} />)}</div>
    <div className="stock-value">变量 stock 目前存着 <strong>{count}</strong></div>
    <Steps labels={['初始值', '先算右边', '再写左边']} selected={index} onSelect={select} />
    <div className="scene-note" aria-live="polite"><strong>{lines[index][0]}</strong>{lines[index][1]}</div>
  </>;
}

function FunctionDiagram() {
  const [index, select] = useState(0);
  const quantity = [2, 6, 0][index];
  const valid = quantity > 0;
  const allowed = valid && quantity <= 5;
  return <>
    <figcaption>函数 canBuy 判断库存够不够</figcaption>
    <div className="condition-tree">
      <code>canBuy(5, {quantity})</code>
      <div>购买量大于 0 吗？<strong>{valid ? '是，继续' : '否，结束'}</strong></div>
      <div className={valid ? '' : 'skipped'}>库存 ≥ 购买量吗？<strong>{valid ? (allowed ? '是' : '否') : '跳过'}</strong></div>
      <code>{String(allowed)} · {allowed ? '够买' : '不能买'}</code>
    </div>
    <Steps labels={['买 2 本', '买 6 本', '买 0 本']} selected={index} onSelect={select} />
    <div className="scene-note" aria-live="polite">{!valid ? '第一条规则就拒绝了 0，函数提前返回 false。' : allowed
      ? '两条规则都满足，函数返回 true。它只做判断，库存仍是 5。' : '6 是正数，但 5 本不够卖，第二条规则让函数返回 false。'}</div>
  </>;
}

// 行、列和交点依次高亮。文字同步指出位置，读者不必只靠颜色辨认。
function ProductGrid() {
  const [mode, setMode] = useState(0);
  const notes = [
    ['横着看 · 一种商品', '第一行从左到右读，编号 1，名字是笔记本，还剩 5 本。下面一行才是铅笔。'],
    ['竖着看 · 同一种信息', '沿 stock 往下看。笔记本剩 5 本，铅笔剩 0 支。两格都表示库存。'],
    ['行和列交叉 · 一个值', '第一行的 stock 这一格写着 5。这个 5 是笔记本的库存，编号在最左边。'],
  ];
  return <>
    <figcaption>商品表 products · 2 行数据，3 列</figcaption>
    <div className="sql-grid"><table aria-label="商品表">
      <thead><tr>{['id 编号', 'name 名称', 'stock 库存'].map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
      <tbody>{initialProducts.map(({ id, name, stock }, row) => <tr key={id}>
        {[id, name, stock].map((value, col) => {
          const lit = mode === 0 ? row === 0 : mode === 1 ? col === 2 : row === 0 && col === 2;
          return <td key={col} className={lit ? 'sql-lit' : ''}>{value}</td>;
        })}
      </tr>)}</tbody>
    </table></div>
    <Steps labels={['看一行', '看一列', '看一格']} selected={mode} onSelect={setMode} />
    <div className="scene-note" aria-live="polite"><strong>{notes[mode][0]}</strong>{notes[mode][1]}</div>
  </>;
}

function TableDiagram({ tables }) {
  // 把关联列排在同一位置。外键从订单指向商品，不能把订单号 31 当作商品编号。
  return <>
    <figcaption>用同一个商品编号，连起两张表</figcaption>
    <div className="join-tables">
      {tables.map(([caption, headers, row], i) => {
        const columns = i === 0 ? [0, 1, 2] : [1, 0, 2];
        return <div key={caption}>
          {i === 1 && <div className="join-line"><b aria-hidden="true">↑</b>订单的商品号指向商品表</div>}
          <table><caption>{caption}</caption>
            <thead><tr>{columns.map(col => {
              const [field, label] = headers[col].split(' ');
              return <th key={field} scope="col">{label}<code>{field}</code></th>;
            })}</tr></thead>
            <tbody><tr>{columns.map(col => <td key={headers[col]}>{row[col]}</td>)}</tr></tbody>
          </table>
        </div>;
      })}
    </div>
    <div className="scene-note">从订单 31 的商品号 1 往上找，能读到商品名 Notebook。订单里的数量 1 是买了几本，商品表里的库存 4 是还剩几本。</div>
  </>;
}

function ServiceDiagram() {
  const [mode, select] = useState(0);
  return <>
    <figcaption>同一家商店，换一种部署方式</figcaption>
    <div className={'service-map' + (mode ? ' split' : '')}>
      <div><SymbolIcon name="server" /><strong>订单</strong><span>保存购买记录</span></div>
      <span>{mode ? '发消息' : '调函数'}<b aria-hidden="true">→</b></span>
      <div><SymbolIcon name="mail" /><strong>通知</strong><span>生成通知</span></div>
    </div>
    <Steps labels={['单体架构', '微服务']} selected={mode} onSelect={select} />
    <div className="scene-note" aria-live="polite"><strong>虚线框代表一起发布的范围</strong>
      {mode ? '这里有两个可以独立更新的程序。订单通过消息通知另一方。改通知文字时可以单独发布通知服务。' :
        '这里只有一个应用。订单和通知可以写在两个文件里，修改通知文字后仍要整体更新。'}</div>
  </>;
}

export default function BookDiagram({ topic, tables }) {
  const journey = journeys[topic];
  return <figure className="book-diagram" key={topic}>
    {journey && <Journey diagram={journey} />}
    {parts[topic] && <AnnotatedText topic={topic} />}
    {(topic === 'go' || topic === 'java') && <StockVariable java={topic === 'java'} />}
    {topic === 'function' && <FunctionDiagram />}
    {topic === 'sql-start' && <ProductGrid />}
    {topic === 'sql' && <TableDiagram tables={tables} />}
    {topic === 'microservices' && <ServiceDiagram />}
  </figure>;
}
