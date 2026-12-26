import { useState } from 'react';
import { orderResult } from './access-result.js';

// 同一笔订单贯穿五节课。每节只显示当前需要操作的选项。
const starts = {
  login: ['alice', 'none', '把「未登录」切换到「已登录」，观察小林的第二次查询。'],
  session: ['alice', 'cookie', '退出会删除会话。切换到「退出后」，看看再查订单的结果。'],
  permissions: ['bob', 'cookie', '订单始终属于小林。保持登录有效，换个人查一查。'],
  jwt: ['alice', 'expired', '对比有效和过期的令牌，再换成小周的有效令牌。'],
  cors: ['alice', 'jwt', '先把来源切到 9000，再把 JWT 换成 Cookie，留意 GET 是否发出。'],
};

export default function AccessLab({ step }) {
  const [initialPerson, initialCredential, hint] = starts[step];
  const [person, setPerson] = useState(initialPerson);
  const [credential, setCredential] = useState(initialCredential);
  const [origin, setOrigin] = useState('8094');
  const result = orderResult(person, credential, origin === '8094');
  const simple = step === 'login' || step === 'session';
  const cors = step === 'cors';
  return <section className="access-lab">
    <h2>模拟查单 · 订单 101</h2>
    <p>{hint}</p>
    <div className="access-controls">
      {!simple && <label>谁来查
        <select value={person} onChange={event => setPerson(event.target.value)}>
          <option value="alice">小林 · 订单本人</option>
          <option value="bob">小周 · 其他顾客</option>
          <option value="clerk">店员 · 有查询权</option>
        </select>
      </label>}
      <label>{simple ? '小林的状态' : '这次带什么'}
        <select value={credential} onChange={event => setCredential(event.target.value)}>
          <option value="none">{step === 'session' ? '退出后' : simple ? '未登录' : '不带凭据'}</option>
          <option value="cookie">{simple ? '已登录 · 有效会话' : '有效会话 Cookie'}</option>
          {!simple && <option value="jwt">有效 JWT</option>}
          {!simple && <option value="expired">过期 JWT</option>}
        </select>
      </label>
      {cors && <label>网页端口
        <select value={origin} onChange={event => setOrigin(event.target.value)}>
          <option value="8094">8094 · 允许</option>
          <option value="9000">9000 · 拒绝</option>
        </select>
      </label>}
    </div>
    <div className="access-result" aria-live="polite" aria-atomic="true">
      {cors && <code>网页 {origin} → 接口 8095 · {result.preflight}</code>}
      <code>{result.request}</code>
      <code>{result.header}</code>
      <strong>{result.status}</strong>
      <span>{result.reason}</span>
    </div>
    <small>页面只做演示，不收集账号或令牌。真实请求见下方「在电脑上验证」。</small>
  </section>;
}
