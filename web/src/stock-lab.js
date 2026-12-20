// 这些条件会原样放进 Go 函数，网页按条件名读取预先运行的结果。
export const stockRules = {
  starter: '起步代码',
  zero: '!found || count == 0',
  missing: '!found',
  reversed: 'found',
};

export function stockBody(rule) {
  if (rule === 'starter') return 'return nil, nil';
  return `count, found := inventory[id]
if ${stockRules[rule]} {
    return nil, nil
}
return []agentruntime.Evidence{{
    ID:   "stock-" + id,
    Text: fmt.Sprintf("库存 %d 本", count),
}}, nil`;
}

export const stockCases = [
  { id: '1', label: '有货', count: 5 },
  { id: '2', label: '卖光', count: 0 },
  { id: '999', label: '无此商品', count: null },
];

// 工具执行成功和业务回答正确要分别检查。只读取库存实验的三步输出，不执行粘贴内容。
export function readStockRun(run) {
  const events = run?.events;
  if (run?.release !== 'shop-stock-practice' || run.status !== 'succeeded' ||
      !Array.isArray(events) || events.length !== 3) return null;
  const [request, result, end] = events;
  const id = request?.data?.query;
  const evidence = result?.data?.evidence;
  const answer = run.answer;
  if (request?.kind !== 'tool_requested' || request.data?.name !== 'lookup_stock' ||
      !stockCases.some(item => item.id === id) ||
      result?.kind !== 'tool_completed' || result.data?.tool !== 'lookup_stock' ||
      !(evidence === null || (Array.isArray(evidence) && evidence.every(item =>
        typeof item?.id === 'string' && typeof item.text === 'string'))) ||
      end?.kind !== 'run_completed' || typeof answer?.text !== 'string' ||
      !Array.isArray(answer.citations) || !answer.citations.every(value => typeof value === 'string') ||
      end.data?.text !== answer.text || JSON.stringify(end.data?.citations) !== JSON.stringify(answer.citations)) return null;
  return { id, evidence: evidence ?? [], text: answer.text, citations: answer.citations };
}

export function checkStock({ id, evidence, text, citations }) {
  const { count } = stockCases.find(item => item.id === id);
  const key = 'stock-' + id;
  if (count === null) {
    if (evidence.length) return '表里没有 999 号，却返回了记录。先检查 found 为假时有没有提前返回。';
    if (citations.length || text !== '未找到该商品。') return '工具没有找到记录，助手应说明未找到，引用也应为空。';
    return '';
  }
  if (!evidence.length) return id === '2'
    ? '2 号这一行存在，库存 0 也要返回记录。检查是否把卖光当成了查不到。'
    : '1 号还有 5 本，却没返回记录。检查是否在找到商品时提前返回了。';
  const expected = '库存 ' + count + ' 本';
  if (evidence.length !== 1 || evidence[0].id !== key || evidence[0].text !== expected)
    return '工具应只返回一条记录，编号为 ' + key + '，内容是“' + expected + '”。';
  if (citations.length !== 1 || citations[0] !== key || text !== '[' + key + '] ' + expected)
    return '工具查对了，再核对助手答复中的数量和引用。引用应为 ' + key + '。';
  return '';
}
