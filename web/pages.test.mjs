import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import { bookOrigin, bookReturn, chapters, chapterURL, lastChapter, bookmarkKey, orderCases } from './src/backend-book.js';
import { textbook } from './src/backend-text.js';
import { chapterTerms } from './src/chapter-terms.js';
import { practiceConcept } from './src/practice-concepts.js';
import { searchTerms, sections } from './src/glossary.js';
import { agentDay, agentLessons, agentStages, dailyVideo, nextAgentLesson, videoGuidePath } from './src/agent-path.js';
import { describeRound, validReport } from './src/model-report.js';
import { dailyPractice, firstAgentReview, nextAgentReview } from './src/agent-daily.js';

import { checkStock, readStockRun, stockCases, stockRules } from './src/stock-lab.js';

import { evaluatePrinter, printerEntry, printerKeywords } from './src/printer-lab.js';

import { advanceRun, pausedRun, advanceRelease, releaseStart } from './src/runtime-practice.js';

test('recovery repeats the unsaved tool call but commits its result only once', () => {
  const early = advanceRun(pausedRun, 'claim');
  assert.equal(early.epoch, 2);
  assert.equal(early.calls, 1);
  const claimed = advanceRun(advanceRun(early, 'expire'), 'claim');
  assert.deepEqual([claimed.epoch, claimed.calls, claimed.events.length], [3, 2, 2]);
  const saved = advanceRun(claimed, 'commit');
  assert.equal(saved.epoch, 3);
  const finished = advanceRun(saved, 'finish');
  assert.deepEqual(finished.events, ['run_created', 'tool_requested', 'tool_completed', 'run_completed']);
  assert.equal(finished.epoch, 4);
  const checked = advanceRun(finished, 'late');
  assert.deepEqual(checked.events, finished.events);
  assert.equal(checked.calls, 2);
  assert.equal(checked.phase, 'checked');
  assert.deepEqual(advanceRun(checked, 'reset'), pausedRun);
});

test('cancellation blocks late writes even without a newer lease', () => {
  const cancelled = advanceRun(pausedRun, 'cancel');
  assert.equal(advanceRun(cancelled, 'claim'), cancelled);
  const checked = advanceRun(cancelled, 'late');
  assert.equal(checked.phase, 'checked');
  assert.equal(checked.epoch, 2);
  assert.deepEqual(checked.events, ['run_created', 'tool_requested', 'run_cancelled']);
});

test('failed evaluations and stale releases do not change pinned versions or audit history', async () => {
  const { incident, evaluations } = JSON.parse(await readFile(new URL('./retrieval-examples.json', import.meta.url), 'utf8'));
  const step = (state, action) => advanceRelease(state, action, evaluations);
  const rejected = step(releaseStart, 'regression');
  assert.equal(rejected.active, 'v1');
  assert.deepEqual(rejected.audit, []);
  assert.deepEqual(rejected.report.cases.map(item => item.passed), [false, false, false, true]);
  const active = step(rejected, 'v2');
  assert.equal(active.active, 'v2');
  const retry = step(active, 'retry');
  assert.deepEqual(retry.tasks, releaseStart.tasks);
  const queued = step(retry, 'create');
  const stale = step(queued, 'stale');
  assert.equal(stale.active, 'v2');
  assert.deepEqual(stale.audit, ['v1 → v2']);
  const rolledBack = step(stale, 'rollback');
  assert.equal(rolledBack.active, 'v1');
  assert.deepEqual(rolledBack.audit, ['v1 → v2', 'v2 → v1']);
  assert.deepEqual(rolledBack.tasks.map(task => task.version), ['v1', 'v2']);
  const wrong = step(rolledBack, 'bothV1');
  assert.ok(!wrong.done);
  const done = step(wrong, 'pinned');
  assert.ok(done.done);
  assert.equal(done.rejected, rejected.report);
  assert.deepEqual(incident.versions.map(run => run.citations.length), [2, 3]);
  assert.equal(incident.versions[1].citations[2], 'outbox-backlog');
  assert.equal(step(done, 'reset'), releaseStart);
});

const printer = JSON.parse(await readFile(new URL('../labs/stack/agentruntime/testdata/printer.json', import.meta.url), 'utf8'));

test('printer retrieval distinguishes missed aliases, unrelated devices and overlapping terms', () => {
  const check = input => evaluatePrinter(printer, printerKeywords(input).keywords);
  const narrow = check('蓝色标签打印机');
  assert.deepEqual(narrow.rows.map(row => row.verdict), ['通过', '漏检', '通过', '通过']);
  assert.deepEqual([narrow.correctHits, narrow.totalHits, narrow.relevant], [1, 1, 2]);
  const broad = check('打印机');
  assert.deepEqual(broad.rows.map(row => row.verdict), ['通过', '漏检', '误检', '通过']);
  assert.deepEqual([broad.correctHits, broad.totalHits, broad.relevant], [1, 2, 2]);
  assert.equal(check('不相关').totalHits, 0);
  const both = check('蓝色标签打印机，蓝标机、标签打印机');
  assert.equal(both.passed, 4);
  assert.equal(both.rows[0].hits.length, 2);
  assert.equal(both.totalHits, 2);
});

test('printer exercise generates the Go snippet from the guide and filters empty terms', async () => {
  const guide = await readFile(new URL('../docs/agent-first-week.md', import.meta.url), 'utf8');
  const { keywords } = printerKeywords(' 蓝色标签打印机，,蓝标机、蓝标机, ');
  assert.deepEqual(keywords, ['蓝色标签打印机', '蓝标机']);
  assert.ok(guide.includes(printerEntry(printer, keywords)));
  for (const text of [' ', '，、,', '"引号"', '}{']) assert.ok(printerKeywords(text).error);
});

const stockSamples = JSON.parse(await readFile(new URL('./src/stock-samples.json', import.meta.url), 'utf8'));

test('stock replays expose exactly which queries each Go condition breaks', () => {
  assert.deepEqual(Object.keys(stockSamples), Object.keys(stockRules));
  const failures = { starter: ['1', '2'], zero: ['2'], missing: [], reversed: ['1', '2', '999'] };
  for (const [rule, rows] of Object.entries(stockSamples)) {
    assert.deepEqual(rows.map(row => row.id), stockCases.map(item => item.id));
    assert.deepEqual(rows.filter(checkStock).map(row => row.id), failures[rule]);
  }
});

test('stock output checker separates a bad lookup from an unsupported citation', () => {
  const soldOut = stockSamples.missing[1];
  const answer = { text: soldOut.text, citations: soldOut.citations };
  const run = {
    release: 'shop-stock-practice', status: 'succeeded', answer,
    events: [
      { kind: 'tool_requested', data: { name: 'lookup_stock', query: '2' } },
      { kind: 'tool_completed', data: { tool: 'lookup_stock', evidence: soldOut.evidence } },
      { kind: 'run_completed', data: answer },
    ],
  };
  assert.deepEqual(readStockRun(run), soldOut);
  assert.match(checkStock({ ...soldOut, citations: [] }), /引用/);
  assert.match(checkStock({ ...soldOut, evidence: [] }), /卖光/);
  assert.match(checkStock({ ...soldOut, evidence: [{ id: 'stock-1', text: '库存 5 本' }] }), /stock-2/);
  for (const invalid of [null, {}, { ...run, status: 'failed' }, { ...run, answer: null },
    { ...run, events: [null, null, null] }, { ...run, answer: { ...answer, citations: [] } }]) {
    assert.equal(readStockRun(invalid), null);
  }
  const [request, result] = run.events;
  request.data.query = '3';
  assert.equal(readStockRun(run), null);
  request.data.query = '999';
  result.data.evidence = [null];
  assert.equal(readStockRun(run), null);
  result.data.evidence = null;
  answer.text = '未找到该商品。';
  answer.citations = [];
  assert.equal(checkStock(readStockRun(run)), '');
});

test('each Agent lesson has a distinct browser warmup, feedback and setup guidance', () => {
  const ids = agentLessons.map(([id]) => id);
  assert.deepEqual(Object.keys(dailyPractice).sort(), [...ids].sort());
  const questions = new Set();
  for (const id of ids) {
    const { setup, question, choices, correct, hint, answer } = dailyPractice[id];
    for (const text of [setup, question, ...choices, hint, answer]) assert.ok(text.trim(), id);
    assert.equal(new Set(choices).size, 2, id);
    assert.equal(choices.filter(choice => choice === correct).length, 1, id);
    questions.add(question);
  }
  assert.equal(questions.size, ids.length);
});

test('today selects the oldest Agent review, breaks ties by day and counts only that lesson', () => {
  const backend = { taskId: 'read-product', date: '2026-01-01' };
  const later = { taskId: 'agent-loop', date: '2026-02-03' };
  const oldest = { taskId: 'agent-context', date: '2026-02-01' };
  const tied = { taskId: 'agent-release', date: oldest.date };
  assert.equal(firstAgentReview([]), undefined);
  assert.equal(firstAgentReview([backend]), undefined);
  assert.deepEqual(firstAgentReview([backend, tied, later, oldest, { ...oldest, date: later.date }]),
    { ...oldest, day: 2, count: 2 });
  assert.deepEqual(firstAgentReview([later, oldest, tied]), { ...oldest, day: 2, count: 1 });
});

test('adapter reports distinguish timeout stages from bad JSON and HTTP errors', async () => {
  const examples = JSON.parse(await readFile(new URL('./src/adapter-samples.json', import.meta.url), 'utf8'));
  for (const [name, example] of Object.entries(examples)) assert.ok(validReport(example), name);
  const first = name => examples[name].exchanges[0];
  assert.match(describeRound(first('late')), /等待响应头时超时/);
  assert.match(describeRound(first('stalled')), /读取正文时超时/);
  assert.match(describeRound(first('busy')), /接口返回错误/);
  assert.match(describeRound(first('typo')), /invalid_reply/);
  for (const patch of [{ transport_error: undefined }, { status: 0 }, { status: 503 },
    { reply: {} }, { decode_error: 'invalid_reply' }, { transport_error: 'other' }]) {
    assert.equal(validReport({ ...examples.late, exchanges: [{ ...first('late'), ...patch }] }), false);
  }
  assert.equal(validReport({ ...examples.ok, exchanges: examples.stalled.exchanges }), false);
});
import { newShop, submitOrder } from './src/order-retry.js';
import { changeDraft, draftStorageKey, loadDrafts } from './src/note-drafts.js';

import { locateOrderTrace, orderTraces, replayTraces } from './src/http-order-traces.js';

test('HTTP lesson excerpts match the source files linked to each response', async () => {
  for (const [id, trace] of Object.entries(replayTraces)) {
    for (const [path, ...lines] of [trace.go, trace.java]) {
      const source = await readFile(new URL('../' + path, import.meta.url), 'utf8');
      const anchor = 'trace-' + id;
      const match = locateOrderTrace(path, source, anchor);
      assert.ok(match, path + ': ' + id);
      const highlighted = source.split('\n').slice(match.start, match.end);
      assert.equal(highlighted.length, lines.length);
      lines.forEach((line, i) => assert.ok(highlighted[i].includes(line)));
      assert.equal(locateOrderTrace(path, '// 学习注释\n' + source, anchor).start, match.start + 1);
      assert.equal(locateOrderTrace(path, source, ''), null);
    }
  }
});

test('a refreshed tab restores each draft with its original note revision', () => {
  const typed = { text: '数据库 4 本，缓存显示 5 本。', revision: 2 };
  const saved = { cache: typed, database: { text: '', revision: 0 }, bad: { text: '缺版本' } };
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  try {
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
      getItem(key) { assert.equal(key, draftStorageKey); return JSON.stringify(saved); }
    } });
    assert.deepEqual(loadDrafts(), { cache: typed, database: saved.database });
  } finally {
    if (previous) Object.defineProperty(globalThis, 'sessionStorage', previous);
    else delete globalThis.sessionStorage;
  }
});

test('a late save clears only the draft that actually finished saving', () => {
  const first = { text: '第一次观察', revision: 0 };
  const another = { text: '另一课的记录', revision: 1 };
  const drafts = { cache: first, database: another };
  const edited = changeDraft(drafts, 'cache', { ...first, text: '补上缓存到期时间' });
  assert.equal(changeDraft(edited, 'cache', null, first), edited);
  assert.deepEqual(changeDraft(drafts, 'cache', null, first), { database: another });
});

test('retry lesson replays sold-out orders and distinguishes the two conflicts', () => {
  const created = submitOrder(newShop(), 'A', 5);
  assert.equal(created.outcome, 'created');
  assert.equal(created.shop.stock, 0);
  for (const [key, quantity, outcome] of [['A', 5, 'replay'], ['A', 1, 'conflict'], ['B', 1, 'shortage']]) {
    const result = submitOrder(created.shop, key, quantity);
    assert.equal(result.outcome, outcome);
    assert.deepEqual(result.shop, { stock: 0, orders: [{ id: 1, key: 'A', quantity: 5 }] });
  }
  // 库存不足时不占用新键，减少数量后还能成功购买。
  const partial = submitOrder(newShop(), 'A', 2);
  const failed = submitOrder(partial.shop, 'B', 5);
  const smaller = submitOrder(failed.shop, 'B', 1);
  assert.equal(failed.outcome, 'shortage');
  assert.equal(smaller.outcome, 'created');
  assert.equal(smaller.shop.stock, 2);
  assert.equal(smaller.shop.orders[1].id, 2);
});

// 按静态版的实际构建路径载入题库，验证真实适配器如何处理旧浏览器进度。
const bundle = await build({
  entryPoints: [new URL('./src/pages.js', import.meta.url).pathname],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});
const { pagesRequest } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const deck = JSON.parse(await readFile(new URL('../docs/study-deck.json', import.meta.url), 'utf8'));
test('each day of the Agent guide opens the same task recommended on the homepage', async () => {
  const days = [];
  for (const stage of agentStages) {
    const text = await readFile(new URL('../' + stage.guide, import.meta.url), 'utf8');
    const links = [...text.matchAll(/\[Day (\d+) · [^\]]+\]\(https:\/\/wohaidingdezhu\.github\.io\/study-go\/#\/tasks\/([a-z-]+)\)/g)];
    assert.deepEqual(links.map(match => match[2]), stage.lessons.map(([id]) => id), stage.guide);
    days.push(...links);
  }
  assert.equal(days.length, 18);
  // 命令行按题库顺序推荐。防止课程页、题库和讲义各自维护出不同的 Day。
  assert.deepEqual(deck.filter(task => task.id.startsWith('agent-')).map(task => task.id), agentLessons.map(([id]) => id));
  assert.deepEqual(days.map(match => match[2]), agentLessons.map(([id]) => id));
  const tasks = deck.map(task => ({ ...task, note: null }));
  for (const [index, match] of days.entries()) {
    assert.equal(Number(match[1]), index + 1);
    assert.equal(agentDay(match[2]), index + 1);
    assert.equal(nextAgentLesson(tasks)[0], match[2]);
    tasks.find(task => task.id === match[2]).note = '完成当天练习';
  }
  assert.equal(nextAgentLesson(tasks), undefined);
});

test('each Agent video excerpt matches one day and links back to the correct exercise', async () => {
  const guide = await readFile(new URL('../' + videoGuidePath, import.meta.url), 'utf8');
  const links = [...guide.matchAll(/\(https:\/\/wohaidingdezhu\.github\.io\/study-go\/#\/tasks\/([a-z-]+)\)/g)];
  assert.deepEqual(links.map(match => match[1]), agentLessons.map(([id]) => id));
  for (const [index, [id]] of agentLessons.entries()) {
    const text = dailyVideo(guide, index + 1, id);
    assert.match(text, /\]\(https:\/\//, id);
    assert.match(text, /带着问题看/, id);
    assert.match(text, /合上视频试一试/, id);
    assert.doesNotMatch(text, /#\/tasks\/|^## /m);
    assert.equal(dailyVideo(guide, index + 1, 'another-task'), '');
  }
});

test('existing week-one notes and early optional work carry forward', () => {
  const completed = new Set(agentLessons.slice(0, 7).map(([id]) => id));
  completed.add('agent-context-lab');
  const tasks = deck.map(task => ({ ...task, note: completed.has(task.id) ? '之前的练习记录' : null }));
  assert.equal(nextAgentLesson(tasks)[0], 'agent-tool-policy');
  tasks.find(task => task.id === 'agent-tool-policy').note = '工具调用次数已核对';
  assert.equal(nextAgentLesson(tasks)[0], 'agent-model-baseline');
});

const task = deck.find(({ id }) => id === 'cache');
const [existing, added] = task.cards;
const savedSchedule = { date: '2099-01-01', streak: 3 };
const storageKey = 'study-go:progress:v1';

function browserProgress(progress, locks = { request: (_key, commit) => commit() }) {
  let value = JSON.stringify(progress);
  let writes = 0;
  globalThis.location = { origin: 'https://study.example' };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } });
  globalThis.localStorage = {
    getItem(key) { assert.equal(key, storageKey); return value; },
    setItem(key, next) { assert.equal(key, storageKey); value = next; writes++; },
  };
  return { read: () => JSON.parse(value), writeCount: () => writes };
}

test('legacy notes without a review table are retained when adding the first cards', async () => {
  const notes = { 'agent-loop': '查过手册，工具查完但没有匹配' };
  const storage = browserProgress({ notes });
  const snapshot = await pagesRequest('/api/study');
  assert.equal(snapshot.due.length, 2);
  assert.deepEqual(storage.read().notes, notes);
  assert.equal(Object.keys(storage.read().reviews).length, 2);
  await pagesRequest('/api/study');
  assert.equal(storage.writeCount(), 1);
});

test('all Agent review points are available only after reveal and never change scores', async () => {
  const storage = browserProgress({ notes: Object.fromEntries(agentLessons.map(([id]) => [id, '学习记录'])), reviews: {} });
  const { due } = await pagesRequest('/api/study');
  const writes = storage.writeCount();
  const cards = deck.filter(task => agentDay(task.id)).flatMap(task => task.cards);
  assert.equal(due.length, cards.length);
  for (const card of due) {
    assert.ok(!('checks' in card) && !('answer' in card));
    const solution = await pagesRequest('/api/review/' + card.id);
    assert.deepEqual(solution.checks, cards.find(entry => entry.id === card.id).checks);
    assert.ok(solution.checks.length >= 2 && solution.checks.every(point => point.trim()), card.id);
    assert.equal(new Set(solution.checks).size, solution.checks.length);
  }
  assert.equal(storage.writeCount(), writes);
});

test('next Agent review combines the earliest day only and keeps per-course counts separate', async () => {
  const reviews = {
    'agent-loop-feedback': { date: '2099-03-04', streak: 1 },
    'agent-loop-status': { date: '2099-03-06', streak: 2 },
    'agent-context-no-match': { date: '2099-03-04', streak: 1 },
    'agent-context-retrieval': { date: '2099-03-04', streak: 1 },
    [existing.id]: savedSchedule,
  };
  browserProgress({ notes: {}, reviews });
  const { tasks, upcoming } = await pagesRequest('/api/study');
  assert.deepEqual(upcoming, { date: savedSchedule.date, count: 1 });
  assert.deepEqual(nextAgentReview(tasks), { date: '2099-03-04', count: 3 });
  assert.deepEqual(tasks.find(t => t.id === 'agent-loop').upcoming, { date: '2099-03-04', count: 1 });
  assert.equal(nextAgentReview(tasks.filter(t => !agentDay(t.id))), null);
});

test('completed task gains new cards while evidence and existing schedules stay saved', async () => {
  const storage = browserProgress({
    notes: { cache: '已验证回源' },
    reviews: { [existing.id]: savedSchedule, retired: { date: '2099-02-01', streak: 2 } },
  });
  const result = await pagesRequest('/api/study');
  const saved = storage.read();
  assert.deepEqual(saved.reviews[existing.id], savedSchedule);
  assert.equal(saved.notes.cache, '已验证回源');
  assert.deepEqual(saved.reviews.retired, { date: '2099-02-01', streak: 2 });
  assert.equal(result.due.length, task.cards.length - 1);
  assert.equal(saved.reviews[added.id].streak, 0);
  assert.equal(Object.keys(saved.reviews).length, task.cards.length + 1);
  await pagesRequest('/api/study');
  assert.equal(storage.writeCount(), 1);
});

test('beginner Agent practice schedules the observed examples and keeps an existing elective review', async () => {
  const storage = browserProgress({ notes: {}, reviews: { 'agent-context-budget': savedSchedule } });
  async function savePractice(id) {
    await pagesRequest('/api/practice/' + id, {
      method: 'POST', body: JSON.stringify({ evidence: '已做实验并记录结果', expectedRevision: 0 }),
    });
  }
  await savePractice('agent-context');
  await savePractice('agent-evaluation');
  const { due } = await pagesRequest('/api/study');
  assert.deepEqual(due.map(card => card.id).sort(), [
    'agent-context-no-match', 'agent-context-retrieval', 'agent-eval-grounding', 'agent-eval-unsupported',
  ]);
  assert.deepEqual(due.filter(card => card.taskId === 'agent-context').map(card => card.id).sort(),
    ['agent-context-no-match', 'agent-context-retrieval']);
  await savePractice('agent-context-lab');
  await savePractice('agent-tool-policy');
  await savePractice('agent-call-id');
  assert.deepEqual(storage.read().reviews['agent-context-budget'], savedSchedule);
  for (const [card, taskId] of [
    ['agent-context-memory', 'agent-context-lab'], ['agent-eval-permission', 'agent-tool-policy'],
    ['agent-loop-tool-calls', 'agent-tool-policy'], ['agent-eval-injection', 'agent-tool-policy'],
    ['agent-call-id-order', 'agent-call-id'], ['agent-call-id-missing', 'agent-call-id'],
  ]) {
    assert.equal(storage.read().reviews[card].streak, 0);
    assert.equal((await pagesRequest('/api/review/' + card)).taskId, taskId);
  }
});

test('unfinished tasks gain no cards and require no storage write', async () => {
  const storage = browserProgress({ notes: {}, reviews: {} });
  const result = await pagesRequest('/api/study');
  assert.deepEqual(result.due, []);
  assert.equal(result.upcoming, null);
  assert.equal(storage.writeCount(), 0);
});

test('the next review counts active cards on the earliest future date only', async () => {
  const reviews = Object.fromEntries(task.cards.map(card => [card.id, { date: '2099-02-01', streak: 1 }]));
  reviews[existing.id] = reviews[added.id] = { date: '2099-01-03', streak: 0 };
  reviews.retired = { date: '2099-01-02', streak: 0 };
  browserProgress({ notes: { cache: '已完成' }, reviews });
  const snapshot = await pagesRequest('/api/study');
  assert.deepEqual(snapshot.due, []);
  assert.deepEqual(snapshot.upcoming, { date: '2099-01-03', count: 2 });
});

test('repair opens the same lesson and rereading it preserves the date of the failed review', async () => {
  const storage = browserProgress({ notes: { cache: '观察过库存' }, reviews: {} });
  const { due } = await pagesRequest('/api/study');
  const card = due[0];
  const endpoint = '/api/review/' + card.id;
  const grade = { method: 'POST', body: JSON.stringify({ date: card.date, streak: card.streak, correct: false }) };
  const { nextDue } = await pagesRequest(endpoint, grade);
  const writes = storage.writeCount();
  for (let visit = 0; visit < 2; visit++) {
    const repair = await pagesRequest(endpoint);
    assert.equal(repair.taskId, task.id);
    assert.equal(repair.question, card.question);
    assert.equal(repair.nextDue, nextDue);
    assert.equal(repair.repair, task.cards.find(item => item.id === card.id).repair);
  }
  await assert.rejects(pagesRequest(endpoint, grade), { status: 409 });
  assert.equal(storage.writeCount(), writes);
  assert.ok(!(await pagesRequest('/api/study')).due.some(item => item.id === card.id));
});

test('a second tab grading a new card before the lock is acquired keeps its schedule', async () => {
  const locks = {
    request(key, commit) {
      const progress = JSON.parse(localStorage.getItem(key));
      progress.reviews[added.id] = savedSchedule;
      localStorage.setItem(key, JSON.stringify(progress));
      return commit();
    },
  };
  const storage = browserProgress({ notes: { cache: '已完成' }, reviews: {} }, locks);
  await pagesRequest('/api/study');
  assert.deepEqual(storage.read().reviews[added.id], savedSchedule);
});

test('saving a practice queues its cards and preserves a previous review score', async () => {
  const storage = browserProgress({ notes: { cache: '旧证据' }, reviews: { [existing.id]: savedSchedule } });
  await pagesRequest('/api/practice/cache', {
    method: 'POST',
    body: JSON.stringify({ evidence: '第二次验证', expectedRevision: 1 }),
  });
  const saved = storage.read();
  assert.equal(saved.notes.cache, '第二次验证');
  assert.equal(Object.keys(saved.reviews).length, task.cards.length);
  assert.deepEqual(saved.reviews[existing.id], savedSchedule);
});

test('two editors cannot overwrite an updated practice or change its review schedule', async () => {
  const storage = browserProgress({ notes: { cache: '旧笔记' }, reviews: { [existing.id]: savedSchedule } });
  const save = (evidence, expectedRevision) => pagesRequest('/api/practice/cache', {
    method: 'POST', body: JSON.stringify({ evidence, expectedRevision }),
  });
  const { tasks } = await pagesRequest('/api/study');
  const original = tasks.find(row => row.id === 'cache').revision;
  assert.equal(original, 1);
  assert.equal((await save('新笔记', original)).revision, 2);
  await assert.rejects(save('旧窗口的草稿', original), { status: 409 });
  assert.equal(storage.read().notes.cache, '新笔记');
  assert.equal((await save('核对后合并', 2)).revision, 3);
  assert.equal((await save('核对后合并', 2)).revision, 3);
  assert.deepEqual(storage.read().reviews[existing.id], savedSchedule);
});

test('each reading chapter has an explanation, valid source and valid practice links', async () => {
  assert.deepEqual(chapters.map(item => item.id), Object.keys(textbook));
  assert.equal(chapters[0].id, 'overview');
  for (const { id, tasks } of chapters) {
    const { title, lead, sections, takeaway, source } = textbook[id];
    assert.ok(title && lead && takeaway && sections.length > 0, id);
    assert.ok(sections.every(([heading, explanation]) => heading && explanation), id);
    if (source) await readFile(new URL('../' + source[0], import.meta.url), 'utf8');
    for (const task of tasks) assert.ok(deck.some(item => item.id === task), task);
  }
});

test('chapter bookmark uses its own key and a missing chapter starts at the beginning', () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    for (const [value, expected] of [['go', 'go'], ['old-page', 'overview'], [null, 'overview']]) {
      let key;
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem(name) { key = name; return value; },
      } });
      assert.equal(lastChapter().id, expected);
      assert.equal(key, bookmarkKey);
    }
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('disabled'); } });
    assert.equal(lastChapter().id, 'overview');
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  }
});

test('reader lookup matches introductory concepts and avoids substring matches for ACK', () => {
  const names = term => searchTerms(term).flatMap(section => section.terms.map(([name]) => name));
  for (const word of ['微服务', '变量', '函数', '单体架构', '分布式系统']) assert.ok(names(word).includes(word));
  assert.ok(names(' ＬＬＭ ').includes('大语言模型'));
  assert.ok(names('agent').includes('智能体'));
  assert.ok(names('ACK').includes('消费确认'));
  assert.ok(!names('ACK').includes('事务回滚'));
});

test('reader and dictionary use the same definitions and examples for each chapter', () => {
  const terms = sections.flatMap(section => section.terms);
  const names = terms.map(([name]) => name);
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual(Object.keys(chapterTerms), chapters.map(item => item.id));
  for (const [id, entries] of Object.entries(chapterTerms)) {
    assert.ok(entries.length >= 2 && entries.length <= 3, id);
    for (const term of entries) {
      const [name] = term;
      assert.equal(term.length, 4, name);
      assert.ok(term.every(text => text.trim()), name);
      assert.ok(searchTerms(name).some(section => section.terms.includes(term)), name);
    }
  }
});

test('every backend and Agent exercise has one concept, a related chapter and a safe return link', () => {
  assert.deepEqual(chapters.flatMap(item => item.tasks).sort(), deck.map(task => task.id).sort());
  for (const chapter of chapters) {
    for (const taskId of chapter.tasks) {
      const term = practiceConcept(taskId);
      assert.ok(term?.[2] && term[3], taskId);
      assert.equal(chapterURL(chapter.id, taskId), '#/basics/' + chapter.id + '?from=' + taskId);
    }
  }
  assert.equal(chapterURL('go', 'stock&other=1'), '#/basics/go');
  assert.equal(chapterURL('go', 'unknown'), '#/basics/go');
});

// 用实际组件生成首帧，避免目录新增章节后只剩正文、忘记配图。
test('every reading chapter opens with an illustrated explanation without a quiz', async () => {
  const diagramBundle = await build({
    stdin: {
      contents: `
        import { renderToStaticMarkup } from 'react-dom/server';
        import BookDiagram from './src/BookDiagram.jsx';
        import StudyShell from './src/StudyShell.jsx';
        import GoVideoLesson from './src/GoVideoLesson.jsx';
        export const lesson = (part, caseId) => renderToStaticMarkup(
          <StudyShell reading={{part}} route={{page:'basics'}}>
            <GoVideoLesson part={part} caseId={caseId} guideURL={() => '#/guide'} />
          </StudyShell>
        );
        import { readingPosition } from './src/backend-book.js';
        export const shell = route => renderToStaticMarkup(
          <StudyShell route={route} reading={route.page === 'basics' ? readingPosition(route) : null} />
        );
        export const render = (topic, tables) => renderToStaticMarkup(<BookDiagram topic={topic} tables={tables} />);
      `,
      loader: 'jsx', resolveDir: new URL('.', import.meta.url).pathname,
    },
    bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', write: false,
    // 用 Node 的服务端渲染器。内存模块没有文件路径，需要显式提供加载 Node 内置模块的起点。
    banner: { js: `import { createRequire } from 'node:module'; const require = createRequire(${JSON.stringify(import.meta.url)});` },
    loader: { '.css': 'empty', '.go': 'text' }, define: { __PAGES__: 'true', 'process.env.NODE_ENV': '"production"' },
  });
  const { render, shell, lesson } = await import(`data:text/javascript;base64,${Buffer.from(diagramBundle.outputFiles[0].text).toString('base64')}`);
  for (const page of ['today', 'agent', 'basics', 'concepts']) {
    const layout = shell({ page, detail: 'java', at: 'lookup' });
    assert.equal((layout.match(/class="sidebar"/g) || []).length, 1);
    assert.equal((layout.match(/aria-current="page"/g) || []).length, 1);
    assert.match(layout, /Java 入门/);
    assert.match(layout, /href="#\/basics\/go\?at=p01">Go 入门/);
  }
  const example = lesson(3, 'change');
  assert.doesNotMatch(example, /class="sidebar"/);
  assert.match(example, /class="syntax-comment"/);
  assert.match(example, /download="lesson03-alt.go"/);
  assert.match(example, /<code>4<\/code>/);
  assert.match(example, /5 − 1/);
  assert.ok(example.indexOf('class="go-source"') < example.indexOf('class="go-flow"'));
  const shopPage = shell({ page: 'basics', detail: 'advanced', at: 'shop-rag' });
  assert.match(shopPage, /href="#\/basics\/advanced\?at=shop-model" aria-current="location">AI 全栈实战/);
  assert.equal((shopPage.match(/aria-current="location"/g) || []).length, 1);
  for (const { id } of chapters) {
    const html = render(id, textbook[id].tables);
    assert.match(html, /<figcaption>[^<]+<\/figcaption>/, id);
    assert.match(html, /class="scene-note"/, id);
    assert.doesNotMatch(html, /concept-question|type="radio"|答对|得分/, id);
    if (id === 'sql') {
      assert.equal((html.match(/<table>/g) || []).length, 2);
      assert.equal((html.match(/<tbody><tr><td>1<\/td>/g) || []).length, 2);
    } else {
      assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1, id);
    }
  }
});

test('diagram steps connect adjacent roles and distinguish a lost reply from a failed purchase', async () => {
  const { journeys } = await import('./src/diagram-data.js');
  for (const [id, { nodes, steps }] of Object.entries(journeys)) {
    assert.ok(textbook[id], id);
    assert.equal(nodes.length, 3, id);
    assert.equal(new Set(steps.map(step => step.label)).size, steps.length, id);
    for (const { from, to, states, label, detail } of steps) {
      assert.ok(nodes[from] && nodes[to] && Math.abs(from - to) <= 1, id);
      assert.equal(states.length, nodes.length, id);
      assert.ok([label, detail, ...states].every(value => value.trim()), id);
    }
  }
  assert.deepEqual(journeys.overview.steps.map(step => [step.from, step.to]), [[0,1], [1,2], [2,1], [1,0]]);
  const lost = journeys.retry.steps.find(step => step.blocked);
  assert.deepEqual(lost.states, ['等待超时', '订单 31', '4 本']);
  assert.match(journeys.retry.steps.at(-1).states[2], /4 本/);
});

test('SQL reading links preserve the step and the way back to an exercise', () => {
  assert.equal(chapterURL('sql-start', 'product-table', 'where'), '#/basics/sql-start?from=product-table&at=where');
  assert.equal(chapterURL('sql-start', '', 'missing'), '#/basics/sql-start');
  assert.equal(chapterURL('sql', '', 'where'), '#/basics/sql');
});

// 真跑教材中的每个例子，避免只验证 SQL 文本、漏掉错误的行数或订单关联。
test('the SQL reader runs its annotated examples against a fresh SQLite database', async () => {
  const { default: init } = await import('sql.js/dist/sql-wasm-inline.js');
  const { runSQL } = await import('./src/sql-engine.js');
  const { sqlSteps } = await import('./src/sql-course.js');
  const { lessons } = await import('./src/sql-lessons.js');
  const SQL = await init();
  assert.deepEqual(sqlSteps.slice(1).map(([key]) => key), Object.keys(lessons));
  const outcomes = {};
  for (const [key, lesson] of Object.entries(lessons)) {
    outcomes[key] = lesson.examples.map(({ lines }) => {
      assert.ok(lines.every(([sql, comment]) => sql && comment));
      return runSQL(SQL, lines.map(([sql]) => sql).join('\n')).map(table => table.rows);
    });
  }
  assert.deepEqual(outcomes.where, [[[['笔记本', 5]]], [[['铅笔', 0]]], [[]]]);
  assert.deepEqual(outcomes.sort, [[[['铅笔', 0]]], [[['笔记本', 5]]]]);
  assert.deepEqual(outcomes.create[0][0], [[3, '尺子', 8]]);
  assert.deepEqual(outcomes.insert[0][0][2], [3, '橡皮', 6]);
  assert.deepEqual(outcomes.update.map(([rows]) => rows.map(row => row[2])), [[4, 0], [5, 0]]);
  assert.deepEqual(outcomes.rollback, [[[[4]], [[5]]], [[[4]], [[4]]]]);
  assert.deepEqual(outcomes.delete[0][1], [[1, '笔记本', 5]]);
  assert.deepEqual(outcomes.count[0][0], [[1, 2, 3]]);
  assert.deepEqual(outcomes.join[0][0], [[101, '笔记本', 1], [102, '笔记本', 2]]);
  assert.deepEqual(outcomes.backend[0][0], [[1, '笔记本', 5]]);
  assert.deepEqual(outcomes.select[1][0], [[1, '笔记本', 5], [2, '铅笔', 0]]);
  assert.throws(() => runSQL(SQL, 'DELETE FROM products WHERE id = 1'), /FOREIGN KEY/);
  assert.throws(() => runSQL(SQL, 'UPDATE products SET stock = -1'), /CHECK/);
  assert.deepEqual(runSQL(SQL, 'SELECT stock FROM products WHERE id=999'), [{ columns: ['stock'], rows: [] }]);
});

test('paired lessons use matching steps, valid bookmark links and actual project code', async () => {
  const { languageSteps, readingPosition } = await import('./src/backend-book.js');
  const { languageLessons } = await import('./src/language-lessons.js');
  assert.deepEqual(languageSteps.slice(1).map(([key]) => key), Object.keys(languageLessons));
  const normalize = text => text.replace(/\s+/g, ' ').trim();
  for (const language of ['go', 'java']) {
    const source = async path => normalize(await readFile(new URL('../' + path, import.meta.url), 'utf8'));
    const small = await source(textbook[language].source[0]);
    const server = await source(language === 'go' ? 'go/order/http.go' : 'java/src/main/java/study/OrderServer.java');
    for (const [step, lesson] of Object.entries(languageLessons)) {
      const route = { detail: language, from: 'stock', at: step };
      assert.equal(readingPosition(route).step, step);
      assert.equal(chapterURL(language, route.from, step), '#/basics/' + language + '?from=stock&at=' + step);
      assert.ok(lesson.title && lesson.intro && lesson.note && lesson.scenes.length > 1);
      assert.ok(lesson.scenes.every(scene => scene.length === 5 && scene.every(Boolean)), step);
      for (const [code, note] of lesson[language]) {
        assert.ok(note && (step === 'http' ? server : small).includes(normalize(code)), language + ' ' + step + ' ' + code);
      }
    }
  }
  assert.equal(readingPosition({ detail: 'java', at: 'rollback' }).step, null);
  assert.equal(chapterURL('java', '', 'types&from=bad'), '#/basics/java');
});

test('returning to the book resumes the language and section, direct chapter links take priority', async () => {
  const { readingPosition } = await import('./src/backend-book.js');
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: key => key === bookmarkKey ? 'java/lookup' : null,
    } });
    const saved = readingPosition({});
    assert.equal(saved.chapter.id, 'java');
    assert.equal(saved.step, 'lookup');
    assert.equal(readingPosition({ detail: 'java' }).step, null);
    assert.equal(readingPosition({ detail: 'go', at: 'error' }).step, 'error');
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  }
});

test('topic diagrams, reading positions, source anchors and related lessons stay in sync', async () => {
  const { groups } = await import('./src/topics/catalog.js');
  const { diagramFor, lessons } = await import('./src/topics/content.js');
  const { readingPosition } = await import('./src/backend-book.js');
  const all = groups.flatMap(group => group.topics.map(([id]) => id));
  assert.equal(all.length, 44);
  assert.equal(new Set(groups.map(group => group.id)).size, groups.length);
  const related = groups.flatMap(group => group.related);
  assert.equal(new Set(related).size, related.length);
  assert.deepEqual(all.sort(), Object.keys(lessons).sort());
  for (const group of groups) {
    for (const chapter of group.related) assert.ok(textbook[chapter], chapter);
    for (const [id, name] of group.topics) {
      const lesson = lessons[id];
      const { title, nodes, steps } = diagramFor(lesson);
      assert.equal(readingPosition({ detail: 'advanced', at: id }).step, id);
      assert.equal(chapterURL('advanced', 'stock', id), '#/basics/advanced?from=stock&at=' + id);
      assert.ok(lesson.title && lesson.boundary && title && nodes.length === 3 && steps.length >= 3, id);
      assert.ok(searchTerms(name).some(section => section.terms.some(t => t[2] === lesson.meaning && t[3] === lesson.example)), name);
      for (const { label, from, to, states, detail } of steps) {
        assert.ok(label && detail && nodes[from] && nodes[to] && Math.abs(to - from) <= 1 && states.every(Boolean), id);
      }
      if (lesson.base) assert.ok(textbook[lesson.base], id);
      if (lesson.java) {
        const java = await readFile(new URL('../' + lesson.java.path, import.meta.url), 'utf8');
        assert.ok(java.split('\n').some(line => line.trim() === lesson.java.start), id);
      }
      if (lesson.compare) assert.equal(lessons[lesson.compare[0]].compare[0], id);
      if (lesson.task) assert.ok(deck.some(task => task.id === lesson.task[0]), id);
      if (lesson.practice) assert.ok(lesson.practice.length === 3 && lesson.practice.every(Boolean), id);
      const file = await readFile(new URL('../' + lesson.source, import.meta.url), 'utf8');
      const lines = file.split('\n').map(line => line.trim());
      assert.ok(lesson.code.length >= 2, id);
      for (const [line, explanation] of lesson.code) assert.ok(explanation && lines.includes(line), id + ' ' + line);
    }
  }
});

test('order access keeps browser visibility, identity and resource permissions distinct', async () => {
  const { orderResult } = await import('./src/topics/access-result.js');
  for (const person of ['alice', 'bob', 'clerk']) {
    for (const credential of ['cookie', 'jwt', 'expired', 'none']) {
      const valid = ['cookie', 'jwt'].includes(credential);
      const expected = !valid ? 401 : person === 'bob' ? 403 : 200;
      assert.equal(Number(orderResult(person, credential, true).status.slice(0, 3)), expected);
      const blocked = orderResult(person, credential, false);
      assert.equal(blocked.status, '网页读不到响应');
      assert.equal(blocked.request.startsWith('GET'), ['cookie', 'none'].includes(credential));
    }
  }
});

test('replay bookmarks resume the selected request only within the order topic', async () => {
  const { readingPosition } = await import('./src/backend-book.js');
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let position = 'advanced/order-flow/conflict';
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: key => key === bookmarkKey ? position : null,
    } });
    assert.equal(readingPosition({}).caseId, 'conflict');
    assert.equal(readingPosition({}).taskId, null);
    const route = { detail: 'advanced', at: 'order-flow', from: 'http' };
    assert.equal(readingPosition(route).caseId, null);
    assert.equal(readingPosition({ ...route, caseId: 'shortage' }).caseId, 'shortage');
    assert.equal(chapterURL('advanced', 'http', 'order-flow', 'shortage'),
      '#/basics/advanced?from=http&at=order-flow&case=shortage');
    assert.equal(chapterURL('advanced', null, 'layers', 'shortage'), chapterURL('advanced', null, 'layers'));
    assert.equal(readingPosition({ ...route, caseId: 'unknown' }).caseId, null);
    assert.deepEqual(bookReturn(bookOrigin('advanced', 'order-flow', 'conflict'), 'http'),
      ['#/basics/advanced?from=http&at=order-flow&case=conflict', '回到订单回放 · 第 5 步']);
    assert.equal(bookReturn('basics-java/lookup')[0], '#/basics/java?at=lookup');
    assert.equal(bookReturn('basics-go')[0], '#/basics/go?at=start');
    assert.equal(bookReturn('http'), null);
    position = 'advanced/order-flow';
    assert.equal(readingPosition({}).caseId, null);
    assert.equal(readingPosition({}).step, 'order-flow');
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  }
});

test('intro examples and seven-step order replay share the verified HTTP messages', async () => {
  const { requestText, responseText } = await import('./src/order-messages.js');
  const flow = JSON.parse(await readFile(new URL('../contracts/order-flow.json', import.meta.url), 'utf8'));
  assert.deepEqual(flow.map(step => step.id), [...Object.keys(orderTraces), 'replay', 'conflict', 'shortage', 'missing']);
  assert.deepEqual(flow.map(step => step.id), orderCases);
  assert.deepEqual(Object.keys(replayTraces), orderCases);
  const [, created, lookup, replay, conflict, shortage] = flow;
  for (const [i, step] of flow.entries()) {
    assert.equal(step.requestId, 'req-0' + (i + 1));
    assert.ok(requestText(step).includes('X-Request-ID: ' + step.requestId));
    assert.ok(responseText(step).startsWith('X-Request-ID: ' + step.requestId + '\n'));
  }
  assert.equal(requestText(lookup), 'GET /orders/1\nX-Request-ID: req-03');
  assert.equal(requestText(created).replace('req-02', 'req-04'), requestText(replay));
  assert.equal(responseText(created).replace('req-02', 'req-04'), responseText(replay));
  assert.ok(responseText(created).includes('\nLocation: /orders/1\n\n'));
  assert.equal(conflict.status, shortage.status);
  assert.notEqual(conflict.response.error, shortage.response.error);
  assert.ok(flow.slice(1).every(step => step.stock === 3 && step.orders === 1));
});

test('old invalid-order source bookmarks still highlight the validation call', async () => {
  for (const path of ['go/order/http.go', 'java/src/main/java/study/OrderServer.java']) {
    const source = await readFile(new URL('../' + path, import.meta.url), 'utf8');
    const match = locateOrderTrace(path, source, 'trace-invalid');
    assert.ok(match && match.start < match.end, path);
    assert.equal(locateOrderTrace(path, source, 'trace-lookup'), null);
  }
});

test('Bilibili Go companion keeps all 34 links, snippets, tracks and bookmarks aligned', async () => {
  const { courseURL, courseStep, courseStage, courseExcerpt } = await import('./src/go-course.js');
  const { readingPosition, lastVideoPosition, videoBookmark } = await import('./src/backend-book.js');
  const episodes = JSON.parse(await readFile(new URL('../contracts/go-course.json', import.meta.url), 'utf8'));
  assert.equal(episodes.length, 34);
  assert.equal(episodes.reduce((sum, row) => sum + row.seconds, 0), 27974);
  for (const [index, episode] of episodes.entries()) {
    const { part, seconds, title, meaning, input, action, output, startNote, actionNote, tryIt, related } = episode;
    assert.equal(part, index + 1);
    assert.ok(seconds > 0 && [title, meaning, input, action, output, startNote, actionNote, tryIt, related].every(Boolean));
    assert.equal(courseURL(part), 'https://www.bilibili.com/video/BV14Cetz4E43/?p=' + part);
    const step = courseStep(part);
    const file = courseStage(part)[3];
    const source = await readFile(new URL('../go/cmd/go-course/' + file + '.go', import.meta.url), 'utf8');
    assert.ok(courseExcerpt(source, part).includes('func ' + step + '('));
    const [detail, at] = related.split(':');
    const target = readingPosition({ detail, at });
    assert.equal(target.chapter.id, detail);
    assert.equal(target.step, at || null);
    assert.equal(readingPosition({ detail: 'go', at: step }).part, part);
    assert.equal(bookReturn(bookOrigin('go', step), 'http')[0], '#/basics/go?from=http&at=' + step);
    assert.equal(chapterURL('java', null, step), '#/basics/java');
  }
  for (const step of ['p00', 'p35', 'p1', 'p05x']) assert.equal(chapterURL('go', null, step), '#/basics/go');
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: key => key === videoBookmark ? 'p27' : 'go/p27',
    } });
    assert.deepEqual(lastVideoPosition(), { step: 'p27', caseId: null });
    assert.equal(readingPosition({}).part, 27);
    assert.equal(readingPosition({ detail: 'go', at: 'lookup' }).step, 'lookup');
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});

test('Go comparisons highlight exactly the changed fragment, including code that refers to another lesson', async () => {
  const { courseStage, courseChange } = await import('./src/go-course.js');
  const { shopLinks } = await import('./src/go-project-links.js');
  const lessons = JSON.parse(await readFile(new URL('../contracts/go-course.json', import.meta.url), 'utf8'));
  for (const lesson of lessons) {
    const { change, part } = lesson;
    assert.ok([change.label, change.before, change.after, change.output, change.why].every(Boolean));
    assert.notEqual(change.output, lesson.output);
    const file = courseStage(part)[3];
    const source = await readFile(new URL('../go/cmd/go-course/' + file + '.go', import.meta.url), 'utf8');
    const { prefix, suffix, original, modified } = courseChange(source, lesson);
    assert.equal(prefix + change.before + suffix, original);
    assert.equal(prefix + change.after + suffix, modified);
    assert.notEqual(original, modified);
    assert.throws(() => courseChange(source, { part, change: { before: 'noSuchExample' } }));
  }
  assert.throws(() => courseChange('// P01\na a', { part: 1, change: { before: 'a' } }));
  for (const [part, [name, anchor, question, explanation]] of Object.entries(shopLinks)) {
    assert.ok(lessons[part - 1] && question && explanation);
    const source = await readFile(new URL('../go/cmd/ai-shop/' + name, import.meta.url), 'utf8');
    assert.equal(source.split('\n').filter(line => line.trim() === anchor).length, 1, name + ': ' + anchor);
  }
});

test('each Go lesson has two annotated standalone programs that differ on just one line', async () => {
  const { goTopics, lessonProgram } = await import('./src/go-program.js');
  const { traceSteps } = await import('./src/go-trace.js');
  const { courseStages } = await import('./src/go-course.js');
  const lessons = JSON.parse(await readFile(new URL('../contracts/go-course.json', import.meta.url), 'utf8'));
  const files = {};
  for (const [, , , file] of courseStages) {
    files[file] ??= await readFile(new URL('../go/cmd/go-course/' + file + '.go', import.meta.url), 'utf8');
  }
  assert.equal(goTopics.length, lessons.length);
  for (const lesson of lessons) {
    assert.ok(goTopics[lesson.part - 1].every(Boolean));
    const versions = [false, true].map(changed => lessonProgram(files, lesson, changed));
    for (const [index, program] of versions.entries()) {
      const steps = traceSteps(lesson, program, index === 1);
      assert.equal(steps.length, 3);
      assert.equal(steps[2].title, index === 1 ? lesson.change.output : lesson.output);
      for (const step of steps) assert.ok(step.note && step.title && step.line >= 0);
      if (lesson.part === 3) assert.deepEqual(steps.map(step => step.line + 1), [6, 7, 8]);
      assert.match(program, /^package main/);
      assert.equal(program.split('func main() {').length, 2);
      assert.match(program, /\/\/.*[一-龥]/);
      assert.doesNotMatch(program, /"study-go\//);
    }
    const [original, changed] = versions.map(program => program.split('\n'));
    assert.equal(original.length, changed.length);
    assert.equal(original.filter((line, i) => line !== changed[i]).length, 1, 'P' + lesson.part);
  }
});

test('Go changed version survives source navigation and resumes independently of the last chapter', async () => {
  const { readingPosition, lastVideoPosition, videoBookmark } = await import('./src/backend-book.js');
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: key => key === videoBookmark ? 'p13/change' : 'go/p13/change',
    } });
    const { goStart } = await import('./src/backend-book.js');
    assert.equal(goStart(), '#/basics/go?at=p13&case=change');
    assert.equal(readingPosition({ detail: 'go', at: 'start' }).part, null);
    assert.equal(readingPosition({}).caseId, 'change');
    assert.deepEqual(lastVideoPosition(), { step: 'p13', caseId: 'change' });
    assert.equal(readingPosition({ detail: 'go', at: 'p13' }).caseId, null);
    assert.equal(bookReturn(bookOrigin('go', 'p13', 'change'), 'http')[0], '#/basics/go?from=http&at=p13&case=change');
    assert.equal(chapterURL('go', null, 'p13', 'replay'), '#/basics/go?at=p13');
    assert.equal(chapterURL('go', null, 'lookup', 'change'), '#/basics/go?at=lookup');
    assert.equal(chapterURL('advanced', null, 'order-flow', 'change'), '#/basics/advanced?at=order-flow');
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});

test('order lab runs the same conditional writes as PostgreSQL and rolls back a failed restock', async () => {
  const { default: init } = await import('sql.js/dist/sql-wasm-inline.js');
  const { runOrderLab } = await import('./src/order-life-sql.js');
  const SQL = await init();
  const statements = {};
  for (const file of ['setup', 'change', 'restore']) {
    statements[file] = await readFile(new URL('../labs/stack/orderlife/' + file + '.sql', import.meta.url), 'utf8');
  }
  const run = (...steps) => runOrderLab(SQL, steps, statements)
    .map(({ result, status, stock }) => [result || 'start', status, stock].join('/'));
  assert.deepEqual(run('suggest', 'other', 'fault', 'cancel', 'cancel', 'pay'), [
    'start/pending/3', 'proposal/pending/3', 'unchanged/pending/3', 'rollback/pending/3',
    'committed/cancelled/5', 'unchanged/cancelled/5', 'unchanged/cancelled/5',
  ]);
  assert.deepEqual(run('pay', 'cancel', 'pay', 'fault'), [
    'start/pending/3', 'committed/paid/3', 'unchanged/paid/3', 'unchanged/paid/3', 'unchanged/paid/3',
  ]);
  assert.throws(() => run('constructor'));
  assert.throws(() => run(...Array(13).fill('cancel')));
});

test('order state bookmarks only accept a bounded sequence of lesson actions', async () => {
  const { readingPosition } = await import('./src/backend-book.js');
  const route = { detail: 'advanced', at: 'order-state', from: 'http' };
  const sequence = 'fault.cancel.cancel';
  assert.equal(readingPosition({ ...route, caseId: sequence }).caseId, sequence);
  assert.deepEqual(bookReturn(bookOrigin('advanced', 'order-state', sequence), 'http'),
    ['#/basics/advanced?from=http&at=order-state&case=fault.cancel.cancel', '回到订单状态实验']);
  for (const caseId of ['cancel..pay', 'conflict', '__proto__', 'pay.bad', 'pay.'.repeat(12) + 'pay']) {
    assert.equal(readingPosition({ ...route, caseId }).caseId, null);
  }
  assert.equal(chapterURL('advanced', null, 'order-flow', sequence), '#/basics/advanced?at=order-flow');
});

test('approval decisions, tool effects and stock stay separate when replaying SQLite', async () => {
  const { default: init } = await import('sql.js/dist/sql-wasm-inline.js');
  const { runOrderLab } = await import('./src/order-life-sql.js');
  const SQL = await init();
  const statements = {};
  for (const file of ['setup', 'change', 'restore', 'decide', 'executed']) {
    statements[file] = await readFile(new URL('../labs/stack/orderlife/' + file + '.sql', import.meta.url), 'utf8');
  }
  const run = (...steps) => runOrderLab(SQL, steps, statements, true)
    .map(({ result, decision, executed, status, stock }) => [result || 'start', decision, executed, status, stock].join('/'));
  assert.deepEqual(run('stranger', 'fail', 'approve', 'approve', 'pay'), [
    'start/waiting/0/pending/3', 'ignored/waiting/0/pending/3', 'rollback/waiting/0/pending/3',
    'executed/approved/1/cancelled/5', 'ignored/approved/1/cancelled/5', 'unchanged/approved/1/cancelled/5',
  ]);
  assert.deepEqual(run('pay', 'approve', 'decline'), [
    'start/waiting/0/pending/3', 'committed/waiting/0/paid/3',
    'stale/approved/0/paid/3', 'ignored/approved/0/paid/3',
  ]);
  assert.deepEqual(run('decline', 'approve').slice(1), ['declined/declined/0/pending/3', 'ignored/declined/0/pending/3']);
  assert.throws(() => run('cancel'));
  assert.throws(() => runOrderLab(SQL, ['approve'], statements));
});

test('approval bookmarks restore decisions without accepting direct cancellation', () => {
  const link = bookOrigin('advanced', 'agent-approval', 'pay.approve');
  assert.deepEqual(bookReturn(link, 'http'), [
    '#/basics/advanced?from=http&at=agent-approval&case=pay.approve', '回到助手确认实验',
  ]);
  assert.equal(chapterURL('advanced', null, 'agent-approval', 'cancel'), '#/basics/advanced?at=agent-approval');
  assert.equal(chapterURL('advanced', null, 'order-state', 'approve'), '#/basics/advanced?at=order-state');
});
