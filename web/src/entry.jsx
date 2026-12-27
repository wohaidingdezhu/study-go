import { Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import BackendBook, { ReaderTools } from './BackendBook.jsx';
import StudyShell from './StudyShell.jsx';
import { chapterURL, readingPosition } from './backend-book.js';
import { currentRoute, guideURL, lazyPage } from './navigation.jsx';
import { draftStorageKey, loadDrafts } from './note-drafts.js';
import './style.css';

// 默认只读教材。进入练习时才加载题库、实验和复习逻辑。
const Workbench = lazyPage(() => import('./main.jsx'));

function App() {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const navigate = () => {
      setRoute(currentRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  // 草稿放在两种视图的共同父级。临时回教材查概念时，未保存的文字仍在。
  const [drafts, setDrafts] = useState(loadDrafts);
  const [canRestore, setCanRestore] = useState(true);
  useEffect(() => {
    try {
      if (Object.keys(drafts).length) sessionStorage.setItem(draftStorageKey, JSON.stringify(drafts));
      else sessionStorage.removeItem(draftStorageKey);
      setCanRestore(true);
    } catch {
      // 存储不可用时，仍保留内存草稿，允许在工作台内来回查资料。
      setCanRestore(false);
    }
  }, [drafts]);

  const reading = route.page === 'basics' ? readingPosition(route) : null;
  // 切换回放只替换当前地址，保留滚动位置。后退键仍然回到上一个页面。
  function selectCase(caseId) {
    history.replaceState(history.state, '', chapterURL(reading.chapter.id, reading.taskId, reading.step, caseId));
    setRoute(currentRoute());
  }
  return <StudyShell route={route} reading={reading} tools={reading && <ReaderTools reading={reading} />}>
    {reading ? <BackendBook onCaseChange={selectCase} reading={reading} route={route} guideURL={guideURL} />
      : <Suspense fallback={<p role="status" className="canvas">正在打开学习工作台…</p>}>
        <Workbench route={route} drafts={drafts} setDrafts={setDrafts} canRestore={canRestore} />
      </Suspense>}
  </StudyShell>;
}

createRoot(document.getElementById('root')).render(<App />);
