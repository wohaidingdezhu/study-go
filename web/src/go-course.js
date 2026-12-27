// 只使用公开视频编号与分集号。链接不带分享来源、账号标识或跟踪参数。
export const courseURL = part => 'https://www.bilibili.com/video/BV14Cetz4E43/?p=' + part;
export const courseStep = part => 'p' + String(part).padStart(2, '0');
export const courseStages = [
  [1, 5, '运行与变量', 'basics'],
  [6, 14, '集合与流程', 'basics'],
  [15, 19, '结构体与接口', 'types'],
  [20, 24, '并发与错误', 'concurrent'],
  [25, 28, '泛型、文件与测试', 'files'],
  [29, 34, '反射、网络与交付', 'advanced'],
];
export const courseStage = part => courseStages.find(([first, last]) => part >= first && part <= last);
export const courseTime = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');

// 按标记取出本集完整函数和注释，避免网页再维护一套逐行代码。
export function courseExcerpt(source, part) {
  const marker = '// ' + courseStep(part).toUpperCase();
  const lines = source.split('\n');
  const start = lines.indexOf(marker);
  if (start < 0) throw new Error('缺少分集标记 ' + marker);
  const end = lines.findIndex((line, i) => i > start && /^\/\/ P\d\d$/.test(line));
  return lines.slice(start + 1, end === -1 ? undefined : end).join('\n').trim();
}

// 只在本集内找一处，不能误改其他集的同名变量。页面和编译检查共用这段逻辑。
export function courseChange(source, { part, change }) {
  const excerpt = courseExcerpt(source, part);
  const target = change.before;
  const offset = excerpt.indexOf(target);
  if (!target || offset === -1 || offset !== excerpt.lastIndexOf(target)) {
    throw new Error('请检查 Go 第 ' + part + ' 集要改动的代码，应当只匹配一处');
  }
  return {
    prefix: excerpt.slice(0, offset),
    suffix: excerpt.slice(offset + target.length),
    original: excerpt,
    modified: excerpt.replace(target, () => change.after),
  };
}
