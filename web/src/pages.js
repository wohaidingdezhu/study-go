import deck from '../../docs/study-deck.json';

const storageKey = 'study-go:progress:v1';
const intervals = [1, 3, 7, 14, 30];
const tasks = new Map(deck.map((task) => [task.id, task]));
const cards = new Map(deck.flatMap((task) => task.cards.map((card) => [card.id, { ...card, task: task.title, taskId: task.id }])));

function dateAfter(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

function readProgress() {
  try {
    // 早期版本可能只保存了笔记。先补空表，再由学习快照为已有笔记补卡。
    const progress = JSON.parse(localStorage.getItem(storageKey)) ?? { notes: {} };
    progress.reviews ??= {};
    return progress;
  } catch {
    throw new Error('无法读取此浏览器的学习进度，请检查浏览器存储设置。');
  }
}

function writeProgress(update) {
  function commit() {
    const progress = readProgress();
    const result = update(progress);
    try { localStorage.setItem(storageKey, JSON.stringify(progress)); }
    catch { throw new Error('无法保存到此浏览器，请检查浏览器存储设置。'); }
    return result;
  }

  // 支持 Web Locks 的浏览器把不同标签页的读改写串行化，再核对评分所用的旧状态。
  if (navigator.locks) return navigator.locks.request(storageKey, commit);

  // 旧浏览器用同一对象库的读写事务排队；读版本和写 localStorage 都在拿到锁后执行。
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('study-go:progress-lock', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('lock');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('lock', 'readwrite');
      let result;
      tx.objectStore('lock').get(storageKey).onsuccess = () => {
        try { result = commit(); } catch (error) { reject(error); tx.abort(); }
      };
      tx.oncomplete = () => { db.close(); resolve(result); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error('无法保存学习进度。')); };
    };
  });
}

// 老浏览器进度只有 notes；已有笔记从版本 1 继续，空笔记从 0 开始。
function noteRevision(progress, id) {
  return progress.noteRevisions?.[id] ?? (progress.notes[id] ? 1 : 0);
}

async function readGuide(name, signal) {
  if (!name || !/^[\w./-]+$/.test(name) || name.split('/').some((part) => !part || part.startsWith('.'))) {
    throw new Error('找不到这份材料。');
  }
  const response = await fetch(`./materials/${name}`, { signal });
  if (!response.ok) throw new Error('找不到这份材料。');
  return { path: name, type: name.slice(name.lastIndexOf('.')), text: await response.text() };
}

// 公网静态版沿用组件的数据约定。练习和评分存在当前浏览器，材料来自发布产物。
export async function pagesRequest(path, options) {
  const url = new URL(path, location.origin);
  if (url.pathname === '/api/study') {
    const progress = readProgress();
    const today = dateAfter();
    const missingCards = [];
    for (const task of deck) {
      if (!progress.notes[task.id]) continue;
      for (const card of task.cards) {
        if (!progress.reviews[card.id]) missingCards.push({ taskId: task.id, cardId: card.id });
      }
    }
    if (missingCards.length) {
      // 锁内重新读取进度。另一标签页刚评分的题目保留原日期，只给已完成练习补缺失题。
      await writeProgress(({ notes, reviews }) => {
        for (const { taskId, cardId } of missingCards) {
          if (notes[taskId]) reviews[cardId] ??= { date: today, streak: 0 };
        }
      });
    }
    const latest = readProgress();
    const { notes, reviews } = latest;
    const scheduled = Object.entries(reviews).filter(([id]) => cards.has(id))
      .sort(([idA, a], [idB, b]) => a.date.localeCompare(b.date) || idA.localeCompare(idB));
    // 卡片已按日期升序排列。每课只统计最近那一天，不混入其他课或更晚的卡片。
    const byTask = new Map();
    let upcoming = null;
    for (const [id, { date }] of scheduled) {
      if (date <= today) continue;
      const taskId = cards.get(id).taskId;
      upcoming ??= { date, count: 0 };
      if (date === upcoming.date) upcoming.count++;
      if (!byTask.has(taskId)) byTask.set(taskId, { date, count: 0 });
      const next = byTask.get(taskId);
      if (date === next.date) next.count++;
    }
    return {
      tasks: deck.map(({ cards: _cards, ...task }) => ({
        ...task, note: notes[task.id] ?? null, revision: noteRevision(latest, task.id),
        upcoming: byTask.get(task.id) ?? null,
      })),
      upcoming,
      due: scheduled.filter(([, review]) => review.date <= today)
        .map(([id, review]) => ({ id, question: cards.get(id).question, task: cards.get(id).task, taskId: cards.get(id).taskId, ...review })),
    };
  }
  if (url.pathname === '/api/guide') return readGuide(url.searchParams.get('path'), options?.signal);

  const [, , action, id] = url.pathname.split('/');
  if (action === 'practice' && tasks.has(id)) {
    const payload = JSON.parse(options.body);
    const evidence = payload.evidence?.trim();
    const expected = payload.expectedRevision ?? 0;
    if (!evidence || evidence.length > 2000) throw new Error('请写一条实际结果，最多 2000 字。');
    return writeProgress((progress) => {
      const { notes, reviews } = progress;
      let revision = noteRevision(progress, id);
      if (notes[id] !== evidence) {
        if (revision !== expected) throw Object.assign(new Error('这条笔记已有新版本，请对照后再保存。'), { status: 409 });
        notes[id] = evidence;
        progress.noteRevisions ??= {};
        progress.noteRevisions[id] = ++revision;
      }
      for (const card of tasks.get(id).cards) reviews[card.id] ??= { date: dateAfter(), streak: 0 };
      return { saved: true, revision };
    });
  }
  if (action === 'review' && cards.has(id)) {
    const { answer, repair, checks, question, task, taskId } = cards.get(id);
    // 当场重答只读取这张卡。刷新纠错页也不会再次评分或移动日期。
    if (options?.method !== 'POST') return { answer, repair, checks, question, task, taskId, nextDue: readProgress().reviews[id]?.date ?? null };
    const { date, streak, correct } = JSON.parse(options.body);
    return writeProgress(({ reviews }) => {
      const previous = reviews[id];
      if (!previous || previous.date !== date || previous.streak !== streak || date > dateAfter()) {
        throw Object.assign(new Error('这张卡的复习进度已经更新。'), { status: 409 });
      }
      const nextDue = dateAfter(correct ? intervals[streak] : 1);
      reviews[id] = { date: nextDue, streak: correct ? Math.min(streak + 1, intervals.length - 1) : 0 };
      return { nextDue };
    });
  }
  throw new Error('没有找到这个接口。');
}
