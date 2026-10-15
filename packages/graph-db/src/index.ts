import { DatabaseSync } from 'node:sqlite';
import { createSqliteGraphDatabase } from './sqlite-graph-core.js';
import type { SqlBinding, SqlGraphPort } from './sqlite-graph-core.js';
import type { GraphDatabase, GraphDatabaseOptions } from './contracts.js';

/** The filesystem driver binds the same EAV transaction core used by OPFS. */
export function createGraphDatabase(options: GraphDatabaseOptions): GraphDatabase {
  const db = new DatabaseSync(options.path);
  try {
    db.exec('PRAGMA foreign_keys = ON');
    const select = (sql: string, bind: readonly SqlBinding[] = []) => db.prepare(sql).all(...bind);
    const execute = (sql: string, bind: readonly SqlBinding[] = []) => { bind.length ? db.prepare(sql).run(...bind) : db.exec(sql); };
    const sql: SqlGraphPort = { select, transaction(work) {
      db.exec('BEGIN IMMEDIATE');
      try { const result = work({ select, execute }); db.exec('COMMIT'); return result; }
      catch (error) { try { db.exec('ROLLBACK'); } catch { /* preserve failure */ } throw error; }
    }, close() { db.close(); } };
    return createSqliteGraphDatabase({ ...options, sql });
  } catch (error) { try { db.close(); } catch { /* core may already close failed initialization */ } throw error; }
}
export * from './contracts.js';
export * from './backup.js';
export * from './sqlite-graph-core.js';
