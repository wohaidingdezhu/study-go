import { lazy } from 'react';
import { goStart } from './backend-book.js';

// 总览和周目录共用一份 Markdown，让网页和仓库中的学习路线始终一致。
export const roadmapPath = 'docs/twelve-week-roadmap.md';
export function guideURL(path, anchor = '', from = '', practice = '') {
  const query = new URLSearchParams();
  if (anchor) query.set('at', anchor);
  if (from) query.set('from', from);
  if (practice) query.set('practice', practice);
  const route = path === roadmapPath ? '#/roadmap' : `#/guide/${encodeURIComponent(path)}`;
  return query.toString() ? route + '?' + query : route;
}
export function currentRoute() {
  const hash = !location.hash || location.hash === '#/' || location.hash === '#/basics/go' ? goStart() : location.hash;
  const [path, search] = hash.slice(2).split('?');
  const [page, raw] = path.split('/');
  try {
    const query = new URLSearchParams(search);
    return { page, detail: decodeURIComponent(raw || ''), at: query.get('at'), from: query.get('from'), practice: query.get('practice'), caseId: query.get('case') };
  } catch {
    return { page: 'basics', detail: '' };
  }
}

// 教材独立可读。下载实验文件出错时，提供明确的恢复方式。
export function lazyPage(load) {
  return lazy(() => load().catch(() => ({
    // 旧标签页可能还在请求上一次部署的文件，刷新后会获得最新的入口。
    default: () => <section className="panel" role="alert">
      <p>课程文件加载失败。请检查网络，或刷新页面获取最新版本。</p>
      <button className="btn" onClick={() => location.reload()}>刷新页面</button>
    </section>,
  })));
}
