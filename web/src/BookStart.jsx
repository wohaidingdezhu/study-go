import { practiceConcept } from './practice-concepts.js';
import { chapters, chapterForTask, chapterURL, lastChapter, videoPart } from './backend-book.js';

// 第一次打开就能读到概念；从教材回来后，入口跟随最后一次阅读，不要求提交练习。
export function BookStart() {
  const chapter = lastChapter();
  const part = videoPart(chapter.id, chapter.at);
  return <section className="panel book-start">
    <strong>零基础先读 · 后端是做什么的？</strong>
    <p>你在商品页点一下，看到“还剩 5 本”。前端负责显示，后端负责查库存。等有人下单，后端还要检查余量、扣库存、记订单。</p>
    <a className="subtle-link" href={chapterURL(chapter.id, null, chapter.at, chapter.caseId)}>{chapter.number === 1
      ? '从第一章开始读' : part ? '继续 Go 跟学 · 第 ' + part + ' 集' : '继续读第 ' + chapter.number + ' 章 · ' + chapter.title} →</a>
    <small>共 {chapters.length} 章，无需做题或安装软件</small>
  </section>;
}

export function PracticeIntroduction({ taskId }) {
  const chapter = chapterForTask(taskId);
  const term = practiceConcept(taskId);
  if (!term) return null;
  const [name, english, meaning, example] = term;
  return <aside className="practice-intro" aria-label="练习前先读">
    <strong>{name}</strong> <span lang="en">{english}</span>
    <p>{meaning}</p>
    <p>{example}</p>
    {chapter && <a className="subtle-link chapter-link" href={chapterURL(chapter.id, taskId)}>读相关章节 · {chapter.title} →</a>}
  </aside>;
}
