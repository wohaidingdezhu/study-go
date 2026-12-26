import { groups } from './catalog.js';
import { access } from './access.js';
import { agent } from './agent.js';
import { java } from './java.js';
import { go } from './go.js';
import { database } from './database.js';
import { systems } from './systems.js';

// 专题正文与查词共用定义，首屏只引入 catalog。图中文字依次对应左、中、右三个角色。
export const lessons = { ...agent, ...access, ...java, ...go, ...database, ...systems };
export function topicTerms(firstId) {
  const group = groups.find(item => item.topics[0][0] === firstId);
  return group.topics.map(([id, name, english]) => [name, english, lessons[id].meaning, lessons[id].example]);
}

export function diagramFor(lesson) {
  return {
    title: lesson.caption,
    nodes: lesson.nodes,
    steps: lesson.frames.map(([label, from, to, left, middle, right, detail]) =>
      ({ label, from, to, states: [left, middle, right], detail })),
  };
}
