// 维护者在仓库根目录运行 node web/stock-replay.mjs 核对网页回放。
// 更新示例时加 --write。Go 的 overlay 只在编译时替换文件，不碰学员写过的 stock.go。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stockRules, stockCases, stockBody, readStockRun, checkStock } from './src/stock-lab.js';

const cwd = fileURLToPath(new URL('../labs/stack/', import.meta.url));
const target = new URL('./src/stock-samples.json', import.meta.url);
const work = mkdtempSync(join(tmpdir(), 'stock-replay-'));
const source = join(work, 'stock.go');
const overlay = join(work, 'overlay.json');
const binary = join(work, process.platform === 'win32' ? 'shop.exe' : 'shop');
const samples = {};
try {
  writeFileSync(overlay, JSON.stringify({ Replace: { [join(cwd, 'cmd/agent-stock-lab/stock.go')]: source } }));
  for (const rule of Object.keys(stockRules)) {
    writeFileSync(source, `package main
import (
  "context"
  ${rule === 'starter' ? '' : '"fmt"'}
  "study-go-stack/agentruntime"
)
var inventory = map[string]int{"1":5, "2":0}
func lookupStock(ctx context.Context, id string) ([]agentruntime.Evidence, error) {
  if err := ctx.Err(); err != nil { return nil, err }
  ${stockBody(rule)}
}
`);
    execFileSync('go', ['build', '-overlay', overlay, '-o', binary, './cmd/agent-stock-lab'], { cwd });
    samples[rule] = stockCases.map(({ id }) => {
      const run = JSON.parse(execFileSync(binary, ['库存 ' + id], { encoding: 'utf8' }));
      const sample = readStockRun(run);
      assert.equal(sample?.id, id);
      return sample;
    });
    if (rule === 'missing') {
      for (const sample of samples[rule]) assert.equal(checkStock(sample), '');
      execFileSync('go', ['test', '-count=1', '-overlay', overlay, '-tags', 'practice', '-v', './cmd/agent-stock-lab'], { cwd, stdio: 'inherit' });
    }
  }
  const json = JSON.stringify(samples, null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(target, json);
  else assert.equal(readFileSync(target, 'utf8'), json, '库存回放有变化，请核对后重新生成。');
  console.log('已核对 4 种写法 × 3 个商品编号。');
} finally {
  rmSync(work, { recursive: true, force: true });
}
