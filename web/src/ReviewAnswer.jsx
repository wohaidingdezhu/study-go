import { useState } from 'react';

// 勾选只帮助学习者判断有没有漏答。只有正式评分按钮会更新复习日期。
export default function ReviewAnswer({ solution, retry = false }) {
  const [checked, setChecked] = useState([]);
  const { checks, answer } = solution;
  if (!checks?.length) return <div className="answer"><h3>参考要点</h3><p>{answer}</p></div>;

  const advice = checked.length < checks.length
    ? (retry ? '还有遗漏，可以再看练习提示。' : '有遗漏或看过提示才想起，选「需要再练」。')
    : (retry ? '这次已补齐要点，下次复习日期不变。' : '如果揭晓前就能独立说全，选「独立答全」。');
  return <div className="answer review-checks">
    <fieldset className="context-options">
      <legend>{retry ? '这次补上了哪些要点？' : '揭晓前，你独立说出了哪些要点？'}</legend>
      <p>勾选帮助自查，可跳过，不会自动评分。</p>
      {checks.map(point => <label key={point}>
        <input type="checkbox" checked={checked.includes(point)} onChange={event => {
          const selected = event.target.checked;
          setChecked(previous => selected ? [...previous, point] : previous.filter(item => item !== point));
        }} />
        <span>{point}</span>
      </label>)}
    </fieldset>
    <p role="status">已勾选 {checked.length} / {checks.length} 项。{advice}</p>
    <details className="course-stage"><summary>看完整参考回答</summary><p>{answer}</p></details>
  </div>;
}
