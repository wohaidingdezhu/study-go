import { chapters, chapterURL, lastChapter } from './backend-book.js';

// 第一次打开就能读到概念；从教材回来后，入口跟随最后一次阅读，不要求提交练习。
export function BookStart() {
  const chapter = lastChapter();
  return <section className="panel book-start">
    <strong>零基础先读 · 后端是做什么的？</strong>
    <p>你在商品页点一下，看到“还剩 5 本”。前端负责显示，后端负责查库存。等有人下单，后端还要检查余量、扣库存、记订单。</p>
    <a className="subtle-link" href={chapterURL(chapter)}>{chapter.number === 1
      ? '从第一章开始读' : '继续读第 ' + chapter.number + ' 章 · ' + chapter.title} →</a>
    <small>共 {chapters.length} 章，无需做题或安装软件</small>
  </section>;
}

export function ChapterLink({ taskId }) {
  const chapter = chapters.find(item => item.tasks.includes(taskId));
  return chapter && <a className="subtle-link chapter-link" href={chapterURL(chapter)}>先读基础 · {chapter.title} →</a>;
}
