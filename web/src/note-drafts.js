// 草稿按课程保存到当前标签页。保留开始编辑时的版本，刷新后仍能发现笔记冲突。
export const draftStorageKey = 'study-go:note-drafts:v1';

export function loadDrafts() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(draftStorageKey)) ?? {};
    return Object.fromEntries(Object.entries(stored).filter(([, draft]) =>
      typeof draft?.text === 'string' && draft.text.length <= 2000 &&
      Number.isSafeInteger(draft.revision) && draft.revision >= 0));
  } catch {
    return {};
  }
}

export function changeDraft(drafts, id, next, expected) {
  // 保存请求返回前，学习者可能已经回到这一课开始下一份草稿。
  if (expected !== undefined && (drafts[id] ?? null) !== expected) return drafts;
  const updated = { ...drafts };
  if (next === null) delete updated[id];
  else updated[id] = next;
  return updated;
}
