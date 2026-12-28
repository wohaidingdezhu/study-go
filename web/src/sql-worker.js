import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import { runSQL } from './sql-engine.js';
import { runOrderLab } from './order-life-sql.js';
import setup from '../../labs/stack/orderlife/setup.sql';
import change from '../../labs/stack/orderlife/change.sql';
import restore from '../../labs/stack/orderlife/restore.sql';

// SQL 入门接收文本，订单实验只接收动作列表。两者每次都开独立的内存库。
const engine = initSqlJs();
self.onmessage = async ({ data }) => {
  try {
    const SQL = await engine;
    if (typeof data === 'string') self.postMessage({ results: runSQL(SQL, data) });
    else self.postMessage({ results: runOrderLab(SQL, data.steps, { setup, change, restore }), change, restore });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
