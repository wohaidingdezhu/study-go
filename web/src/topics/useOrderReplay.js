import { useEffect, useMemo, useRef, useState } from 'react';
import { maxActions } from '../order-life.js';
import { useSqlWorker } from '../useSqlWorker.js';

// 两门课共用撤回、恢复和执行逻辑。书签只存动作，页面再次打开时重新从数据库读结果。
export function useOrderReplay(caseId, onCaseChange, approval = false) {
  const [retry, setRetry] = useState(0);
  const request = useMemo(() => ({ steps: caseId ? caseId.split('.') : [], approval }), [caseId, retry, approval]);
  const { busy, response } = useSqlWorker(request);
  const lab = useRef(null);
  const initial = useRef(caseId);
  useEffect(() => {
    if (initial.current) lab.current?.scrollIntoView();
  }, []);
  const history = response?.results;
  return {
    lab, busy, response, history, current: history?.at(-1), steps: request.steps,
    full: request.steps.length >= maxActions,
    play: list => onCaseChange(list.join('.') || null),
    retry: () => setRetry(n => n + 1),
  };
}
