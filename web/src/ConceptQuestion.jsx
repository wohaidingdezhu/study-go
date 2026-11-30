import { useState } from 'react';

export default function ConceptQuestion({ lesson, onCorrect, children, title = '用自己的判断试一次' }) {
  const [choice, setChoice] = useState('');
  const correct = choice === lesson.correct;
  return <section className="concept-question"><h3>{title}</h3><p>{lesson.question}</p>
    <div className="concept-options">{lesson.choices.map((option) =>
      <button className="btn" key={option} aria-pressed={option === choice} onClick={() => {
        setChoice(option);
        if (option === lesson.correct) onCorrect?.();
      }}>{option}</button>)}</div>
    <p className="feedback" role="status">{choice && (correct ? '答对了。' + lesson.answer : '再想想。' + lesson.hint)}</p>
    {correct && children}
    {!correct && <details><summary>看看解释</summary><p>{lesson.answer}</p></details>}
  </section>;
}
