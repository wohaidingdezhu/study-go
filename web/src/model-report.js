// 请求可能在响应头到达前就中断。没有状态码时，必须带有明确的传输错误。
// 页面也接受学员粘贴的 JSON，所以先检查即将显示的字段，再渲染。
function validRound(round) {
  if (typeof round?.request?.question !== 'string') return false;
  const { status, request, transport_error: transport, decode_error: decode, reply } = round;
  const received = Number.isInteger(status) && status >= 100 && status <= 599;
  if (transport !== undefined) {
    if (!['timeout', 'canceled', 'io_error'].includes(transport) || reply || decode ||
        (status !== undefined && status !== 200)) return false;
  } else if (!received) return false;
  return request.results === null || (Array.isArray(request.results) &&
    request.results.every(result => Array.isArray(result?.evidence)));
}

export function validReport(report) {
  const { exchanges, run } = report ?? {};
  if (!Array.isArray(exchanges) || !exchanges.length || !exchanges.every(validRound)) return false;
  if (run?.status === 'failed') return typeof run.error === 'string';
  return run?.status === 'succeeded' && exchanges.every(round => !round.transport_error && !round.decode_error && round.status === 200) &&
    Array.isArray(run.answer?.citations) && run.answer.citations.every(id => typeof id === 'string');
}

// 先检查传输，再看格式与决策。即使已经收到了 200，读取正文也可能超时。
export function describeRound({ status, reply, transport_error: transport, decode_error: decode }) {
  if (transport === 'timeout') return status === undefined
    ? '等待响应头时超时（timeout），还没有收到状态码。'
    : '读取正文时超时（timeout），没有拿到完整的模型回复。';
  if (transport === 'canceled') return '请求已取消（canceled）。';
  if (transport === 'io_error') return '传输中断（io_error），检查连接及读取过程。';
  if (status !== 200) return '接口返回错误';
  if (decode === 'reply_too_large') return '回复超过本实验的 64 KiB 上限，已停止解析。';
  if (decode === 'extra_content') return '适配器拒绝了多余内容（extra_content）。第一份对象后面还有内容。';
  if (decode === 'invalid_reply') return '适配器读不懂回复（invalid_reply）。检查 JSON 格式、字段拼写和类型。';
  if (reply?.call && reply?.answer) return '同时要求查工具和作答，执行器拒绝了这份决策';
  if (reply?.call) return '提出工具请求';
  return reply?.answer ? '给出回答' : '没有可用决策';
}
