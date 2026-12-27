// 发布时把 34 集的改法编译到一份临时程序里，按集号核对输出。
// 指定集号时只修改并运行这一集，适合跟读。overlay 不会写回学习者的源文件。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { courseChange, courseStage } from './src/go-course.js';

export function checkGoVariants(part) {
  const lessons = JSON.parse(readFileSync(new URL('../contracts/go-course.json', import.meta.url), 'utf8'));
  const selected = part === undefined ? lessons : lessons.filter(lesson => lesson.part === part);
  if (!selected.length) throw new Error('请指定 1～' + lessons.length + ' 之间的集数');
  const cwd = fileURLToPath(new URL('../go/', import.meta.url));
  const files = new Map();
  for (const lesson of selected) {
    const name = courseStage(lesson.part)[3] + '.go';
    const source = files.get(name) ?? readFileSync(join(cwd, 'cmd/go-course', name), 'utf8');
    const { original, modified } = courseChange(source, lesson);
    files.set(name, source.replace(original, () => modified));
  }

  const work = mkdtempSync(join(tmpdir(), 'study-go-course-'));
  try {
    const replacements = {};
    for (const [name, content] of files) {
      writeFileSync(join(work, name), content);
      replacements[join(cwd, 'cmd/go-course', name)] = join(work, name);
    }
    const overlay = join(work, 'overlay.json');
    writeFileSync(overlay, JSON.stringify({ Replace: replacements }));
    const binary = join(work, process.platform === 'win32' ? 'course.exe' : 'course');
    execFileSync('go', ['build', '-overlay', overlay, '-o', binary, './cmd/go-course'], { cwd });
    for (const lesson of selected) {
      const lines = execFileSync(binary, [String(lesson.part)], { encoding: 'utf8', timeout: 8000 }).trimEnd().split(/\r?\n/);
      // P33 复用订单服务，会先打印一行带随机请求编号的日志。核对路径和状态，再读程序结果。
      if (lesson.part === 33) {
        const log = JSON.parse(lines.shift());
        assert.equal(log.path, '/products/999');
        assert.equal(log.status, 404);
      }
      const output = lines.join('\n');
      assert.equal(output, lesson.change.output, 'Go 第 ' + lesson.part + ' 集改动后的输出与网页不一致，得到 ' + output);
      if (part !== undefined) console.log(output);
    }
    if (part === undefined) console.log('Go 跟学 · 已编译并核对 ' + selected.length + ' 个改动示例');
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkGoVariants(process.argv[2] === undefined ? undefined : Number(process.argv[2]));
}
