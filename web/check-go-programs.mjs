// 将页面提供下载的每个 main.go 当作独立程序编译。Go 按包并行构建，共用编译缓存。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { courseStages, courseStep } from './src/go-course.js';
import { lessonProgram } from './src/go-program.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const lessons = JSON.parse(read('contracts/go-course.json'));
const files = {};
for (const [, , , file] of courseStages) files[file] ??= read('go/cmd/go-course/' + file + '.go');
const work = mkdtempSync(join(tmpdir(), 'go-lessons-'));
try {
  writeFileSync(join(work, 'go.mod'), 'module lessons\n\ngo 1.22\n');
  const binaries = join(work, 'bin');
  mkdirSync(binaries);
  const checks = [];
  for (const lesson of lessons) {
    for (const changed of [false, true]) {
      const name = courseStep(lesson.part) + (changed ? 'changed' : '');
      mkdirSync(join(work, name));
      writeFileSync(join(work, name, 'main.go'), lessonProgram(files, lesson, changed));
      checks.push([name, changed ? lesson.change.output : lesson.output]);
    }
  }
  execFileSync('go', ['build', '-p', '4', '-o', binaries, './...'], { cwd: work, env: { ...process.env, GOWORK: 'off' } });
  for (const [name, expected] of checks) {
    const file = join(binaries, name + (process.platform === 'win32' ? '.exe' : ''));
    const output = execFileSync(file, [], { cwd: work, encoding: 'utf8', timeout: 8000 });
    assert.equal(output.trimEnd(), expected, name);
  }
  console.log('Go 独立程序 · 已运行并核对 ' + checks.length + ' 个版本');
} finally {
  rmSync(work, { force: true, recursive: true });
}
