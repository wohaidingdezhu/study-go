import { groups } from './catalog.js';
import { access } from './access.js';
import { shop } from './shop.js';
import { agent } from './agent.js';
import { java } from './java.js';
import { go } from './go.js';
import { database } from './database.js';
import { orders } from './orders.js';
import { systems } from './systems.js';

// 专题正文与查词共用定义，首屏只引入 catalog。图中文字依次对应左、中、右三个角色。
export const lessons = { ...agent, ...shop, ...orders, ...access, ...java, ...go, ...database, ...systems };
// 词典使用稳定的组编号。调整小节顺序不会改变词典归属。
export function topicTerms(groupId) {
  const group = groups.find(item => item.id === groupId);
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
