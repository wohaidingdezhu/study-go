import { execFileSync } from 'node:child_process';
import { copyFile, lstat, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { retrievalExamples } from './retrieval-examples.mjs';
import { checkGoVariants } from './check-go-variants.mjs';

const pages = process.argv.includes('--pages');
// 在发布前编译改动示例。日常只读网页仍然不要求本机装 Go。
if (pages) checkGoVariants();
const output = pages ? 'dist-pages' : 'dist';
// 公网页面用带内容哈希的资源名，浏览器不会在新 HTML 载入后复用旧代码。
await rm(output, { recursive: true, force: true });
const revision = /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? '') ? process.env.GITHUB_SHA : 'local';
// 发布时用 Go 测试样本生成回放，避免网页与执行器使用两份手工维护的轨迹。
const replay = pages ? execFileSync('go', ['run', './cmd/agent-runtime', 'replay'], { cwd: '../labs/stack', encoding: 'utf8' }) : 'null';

// 公网课取本次 Go 回放，本地网页可直接使用随课样本，无需为首次构建安装 Go。
const samples = pages ? retrievalExamples(JSON.parse(replay)) : JSON.parse(await readFile('retrieval-examples.json', 'utf8'));

// SQL 课单独加载 SQLite。使用自带引擎的 JS 版本，兼容本地服务器和 Pages 子目录。
const worker = await build({
  loader: { '.sql': 'text' },
  entryPoints: ['src/sql-worker.js'], bundle: true, format: 'iife', minify: true,
  charset: 'utf8', outdir: `${output}/assets`, entryNames: 'chunk-[hash]', metafile: true,
  // sql.js 同时支持 Node，浏览器不会走使用这些模块的分支。
  external: ['node:fs', 'node:crypto'],
  banner: { js: '/*\n' + await readFile('node_modules/sql.js/LICENSE', 'utf8') + '\n*/' },
});
const workerURL = './' + relative(output, Object.keys(worker.metafile.outputs)[0]).replaceAll('\\', '/');

const result = await build({
  entryPoints: ['src/entry.jsx'],
  loader: { '.go': 'text' },
  bundle: true,
  format: 'esm',
  splitting: true,
  charset: 'utf8',
  chunkNames: 'chunk-[hash]',
  minify: true,
  outdir: `${output}/assets`,
  entryNames: pages ? 'app-[hash]' : 'app',
  metafile: true,
  define: { 'process.env.NODE_ENV': '"production"', __PAGES__: String(pages), __SQL_WORKER__: JSON.stringify(workerURL), __RETRIEVAL_EXAMPLES__: JSON.stringify(samples), __AGENT_REPLAY__: JSON.stringify(JSON.parse(replay)) },
  jsx: 'automatic',
});
// 只预加载阅读页的静态依赖。练习和进度模块在需要时再加载。
const files = result.metafile.outputs;
function entryPath(source) {
  const path = Object.keys(files).find(name => files[name].entryPoint === source);
  if (!path) throw new Error('找不到构建入口 ' + source);
  return path;
}
const main = entryPath('src/entry.jsx');
const initial = new Set();
function includeStatic(path) {
  if (initial.has(path)) return;
  initial.add(path);
  for (const item of files[path].imports) {
    if (item.kind === 'import-statement' && !item.external) includeStatic(item.path);
  }
}
includeStatic(main);
// 共用侧栏不能让阅读首屏顺带下载其他小节、题库或 Markdown 解析器。
const lazyOnly = new Set(['src/main.jsx', 'src/LanguageLesson.jsx', 'src/language-lessons.js',
  'src/SqlLesson.jsx', 'src/sql-lessons.js', 'src/glossary.js', 'src/topics/content.js', '../contracts/order-flow.json',
  'src/GoVideoLesson.jsx', '../contracts/go-course.json', '../contracts/ai-shop.json']);
for (const path of initial) {
  for (const input of Object.keys(files[path].inputs)) {
    if (lazyOnly.has(input) || input.endsWith('study-deck.json') || input.includes('/markdown-it/')) {
      throw new Error('阅读首页意外加载了延迟模块 ' + input);
    }
  }
}
const assetURL = path => './' + relative(output, path).replaceAll('\\', '/');
const preload = [...initial].filter(path => path !== main)
  .map(path => `<link rel="modulepreload" href="${assetURL(path)}">`).join('\n    ');
const html = (await readFile('index.html', 'utf8'))
  .replace('<title>', pages ? `<meta name="build-revision" content="${revision}">\n    <title>` : '<title>')
  .replace('./assets/app.css', assetURL(files[main].cssBundle))
  .replace('<script type="module"', preload + '\n    <script type="module"')
  .replace('./assets/app.js', assetURL(main));
await writeFile(`${output}/index.html`, html);
const bytes = await Promise.all([...initial].map(async path => gzipSync(await readFile(path)).length));
console.log(`首屏 JS 约 ${(bytes.reduce((sum, value) => sum + value, 0) / 1024).toFixed(1)} KiB（gzip，${initial.size} 个模块）`);
if (pages) {
  await writeFile(`${output}/.nojekyll`, '');

  // 仅复制课程与示例源码。被 Git 忽略的个人进度、构建目录不会进入发布产物。
  const paths = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'README.md', 'docs', 'exercises', 'go', 'java', 'labs', 'scripts'], { cwd: '..', encoding: 'utf8' });
  const types = new Set(['.md', '.go', '.java', '.py', '.sh', '.sql', '.lua', '.yaml', '.xml', '.cjs', '.js']);
  for (const path of new Set(paths.split('\0'))) {
    if (!types.has(extname(path)) || path.split('/').some((part) => part.startsWith('.'))) continue;
    const source = join('..', path);
    // 改名尚未提交时，Git 索引可能仍列出旧路径。保留其他读文件错误。
    const entry = await lstat(source).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!entry?.isFile()) continue;
    const destination = join(output, 'materials', path);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(source, destination);
  }
}
