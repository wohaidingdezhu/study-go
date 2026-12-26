// 公开教材离线模拟一次查单。只用虚构身份，不接触浏览器的真实 Cookie 或登录信息。
export function orderResult(person, credential, allowed) {
  const bearer = credential === 'jwt' || credential === 'expired';
  const headers = {
    none: '未附上登录凭据',
    cookie: 'Cookie: study_order_session=（示意编号）',
    jwt: 'Authorization: Bearer （有效令牌）',
    expired: 'Authorization: Bearer （过期令牌）',
  };
  const preflight = bearer ? 'OPTIONS → ' + (allowed ? '204 允许' : '未通过') : '本次 GET 无需预检';
  const request = 'GET /orders/101';
  if (!allowed) {
    return {
      preflight, request: bearer ? '没有发出 GET' : request, header: bearer ? '只发出了预检请求' : headers[credential],
      status: '网页读不到响应',
      reason: bearer ? '来源未获准，浏览器在预检时停下。订单接口还没有收到查询。'
        : '浏览器直接发送了 GET。本例服务拒绝这个来源，也没有返回允许跨域读取的头，网页脚本拿不到状态码或正文。',
    };
  }
  const trace = { preflight, request, header: headers[credential] };
  if (credential === 'none' || credential === 'expired') {
    return { ...trace, status: '401 · 需要登录', reason: credential === 'expired'
      ? '已经超过 exp 规定的时间。本次请求没有可用身份，需要重新获取有效凭据。'
      : '服务没有收到有效凭据。即使你知道订单属于谁，也得先证明自己的身份。' };
  }
  if (person === 'alice' || person === 'clerk') {
    return { ...trace, status: '200 · 订单 101，笔记本 2 本', reason: person === 'alice'
      ? '服务确认当前用户是小林，她是这笔订单的所有者。'
      : '店员可以按角色查看这笔订单。此处没有授予修改或退款权限。' };
  }
  return { ...trace, status: '403 · 无权查看', reason: '小周的身份有效，但这笔订单属于小林。换一种登录凭据也不会改变订单归属。' };
}
