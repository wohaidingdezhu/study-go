import { useEffect, useRef } from 'react';
import { locateOrderTrace } from './http-order-traces.js';

export default function SourceGuide({ content, at }) {
  const marker = useRef(null);
  const match = locateOrderTrace(content.path, content.text, at);
  useEffect(() => { marker.current?.scrollIntoView({ block: 'center' }); }, [content, at]);
  const title = <h1>{content.path.split('/').at(-1)}</h1>;
  if (!match) return <>{title}<pre>{content.text}</pre></>;
  const lines = content.text.split('\n');
  const before = lines.slice(0, match.start);
  const after = lines.slice(match.end);
  return <>{title}<p>本题从第 {match.start + 1} 行读起。{match.explanation}</p>
    <pre><code>{before.length > 0 && before.join('\n') + '\n'}<mark className="trace-source" ref={marker}
      aria-label={`本题代码，从第 ${match.start + 1} 行开始`}>{lines.slice(match.start, match.end).join('\n')}</mark>{after.length > 0 && '\n' + after.join('\n')}</code></pre></>;
}
