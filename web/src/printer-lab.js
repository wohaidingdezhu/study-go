// 只模拟新增的这一条手册。四个问题都不命中原有手册，因此无需模拟多条资料的排序。
export function printerKeywords(input) {
  const terms = input.split(/[,，、]/).map(word => word.trim()).filter(Boolean);
  // 空字符串会匹配任何问题。限制输入范围，保证示例能直接作为 Go 字符串使用。
  if (!terms.length) return { error: '请先输入一个关键词，例如蓝色标签打印机。' };
  if (terms.some(word => !/^[\u4e00-\u9fffA-Za-z0-9 ]+$/.test(word))) {
    return { error: '只需输入关键词，用逗号隔开。不用输入引号、括号或 Go 代码。' };
  }
  return { keywords: [...new Set(terms.map(word => word.toLowerCase()))] };
}

export function evaluatePrinter(manual, keywords) {
  const rows = manual.cases.map(item => {
    // 与 Go 的 strings.Contains 一致。即使命中两个词，同一条手册只返回一次。
    const hits = keywords.filter(word => item.question.toLowerCase().includes(word));
    const found = hits.length > 0;
    const verdict = found === item.relevant ? '通过' : found ? '误检' : '漏检';
    return { ...item, hits, found, verdict };
  });
  const matched = rows.filter(row => row.found);
  return {
    rows,
    passed: rows.filter(row => row.verdict === '通过').length,
    // 本课按问题计数。没有检索结果时，精确率的分母为零，页面单独说明。
    correctHits: matched.filter(row => row.relevant).length,
    totalHits: matched.length,
    relevant: rows.filter(row => row.relevant).length,
  };
}

export function printerEntry(manual, keywords) {
  const words = keywords.map(word => JSON.stringify(word)).join(', ');
  return '{[]string{' + words + '}, Evidence{' + JSON.stringify(manual.id) + ', ' + JSON.stringify(manual.text) + '}},';
}
