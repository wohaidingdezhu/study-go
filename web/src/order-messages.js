// 入门三步和完整回放用相同格式展示关键字段。省略主机、长度等与本节无关的响应头。
export function requestText({ method, path, requestId, key, body }) {
  const lines = [method + ' ' + path, 'X-Request-ID: ' + requestId];
  if (body) lines.push('Content-Type: application/json', 'Idempotency-Key: ' + key, '', JSON.stringify(body));
  return lines.join('\n');
}

export function responseText({ requestId, location, response }) {
  const lines = ['X-Request-ID: ' + requestId];
  if (location) lines.push('Location: ' + location);
  return [...lines, '', JSON.stringify(response)].join('\n');
}
