// 工具返回和回答引用来自回放的不同位置。分别取出才能判断资料在哪一步缺失。
export function retrievalExamples(report) {
  const scenarios = Object.fromEntries(['incident', 'unmatched'].map(id => {
    const scenario = report.scenarios.find(scenario => scenario.id === id);
    const versions = [1, 2].map(version => {
      const run = scenario.runs.find(run => run.release === 'ops-runbook-v' + version);
      const observation = run.events.find(event => event.kind === 'tool_completed');
      return { evidence: observation.data.evidence, citations: run.answer.citations };
    });
    return [id, { question: scenario.input, versions }];
  }));
  return { ...scenarios, evaluations: report.evaluations };
}
