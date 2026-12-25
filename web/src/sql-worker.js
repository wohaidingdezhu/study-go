import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import { runSQL } from './sql-engine.js';

// 在独立线程里执行，查询耗时过长时页面仍可操作。只接收文本，不接触学习记录。
const engine = initSqlJs();
self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ results: runSQL(await engine, data) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
