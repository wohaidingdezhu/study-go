import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import { runSQL } from './sql-engine.js';
import { runOrderLab } from './order-life-sql.js';
import setup from '../../labs/stack/orderlife/setup.sql';
import change from '../../labs/stack/orderlife/change.sql';
import restore from '../../labs/stack/orderlife/restore.sql';
import decide from '../../labs/stack/orderlife/decide.sql';
import executed from '../../labs/stack/orderlife/executed.sql';

// SQL 入门接收文本，订单实验只接收动作列表。两者每次都开独立的内存库。
const engine = initSqlJs();
self.onmessage = async ({ data }) => {
  try {
    const SQL = await engine;
    if (typeof data === 'string') self.postMessage({ results: runSQL(SQL, data) });
    else {
      const results = runOrderLab(SQL, data.steps, { setup, change, restore, decide, executed }, data.approval);
      self.postMessage({ results, change, restore, decide });
    }
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
