// 入门三步和完整回放用相同格式展示关键字段。省略主机、长度等与本节无关的响应头。
export function requestText({ method, path, key, body }) {
  const start = method + ' ' + path;
  if (!body) return start;
  return [start, 'Content-Type: application/json', 'Idempotency-Key: ' + key, '', JSON.stringify(body)].join('\n');
}

export function responseText({ location, response }) {
  return (location ? 'Location: ' + location + '\n\n' : '') + JSON.stringify(response);
}
