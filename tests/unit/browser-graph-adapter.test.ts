import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';
import * as db from '../../packages/graph-db/src/index.js';
import type { GraphDatabase } from '../../packages/graph-db/src/index.js';
import { id, pathFor } from '../support/project-journal-runtime.js';

interface SqlPort {
  select(sql: string, bind?: readonly (string | number | null)[]): readonly Record<string, unknown>[];
  transaction<T>(work: (port: { select: SqlPort['select']; execute(sql: string, bind?: readonly (string | number | null)[]): void }) => T): T;
  close(): void;
}
function driver(path = ':memory:') {
  const sqlite = new DatabaseSync(path); let active = false; let reject = false;
  const select: SqlPort['select'] = (sql, bind = []) => sqlite.prepare(sql).all(...bind);
  const execute = (sql: string, bind: readonly (string | number | null)[] = []) => { if (reject && sql.startsWith('INSERT INTO graph_transactions_v1')) throw new Error('INJECTED_SQL_FAILURE'); bind.length ? sqlite.prepare(sql).run(...bind) : sqlite.exec(sql); };
  const port: SqlPort = { select, transaction(work) { if (active) throw new Error('NESTED_TRANSACTION'); active = true; sqlite.exec('BEGIN IMMEDIATE'); try { const result = work({ select, execute }); sqlite.exec('COMMIT'); return result; } catch (error) { sqlite.exec('ROLLBACK'); throw error; } finally { active = false; } }, close: () => sqlite.close() };
  return { port, setReject: (value: boolean) => { reject = value; }, execute, sqlite };
}
function portable(port: SqlPort): GraphDatabase {
  const factory = (db as unknown as { createSqliteGraphDatabase?: (options: { sql: SqlPort; path: string; uuid: { next(): string }; clock: { now(): number }; initialRevision?: number }) => GraphDatabase }).createSqliteGraphDatabase;
  if (!factory) throw new Error('SQL_CORE_CAPABILITY_UNAVAILABLE: setup RED'); return factory({ sql: port, path: ':memory:', uuid: { next: id }, clock: { now: () => 1 } });
}
async function adopted(port: SqlPort, filename: string): Promise<GraphDatabase> {
  const modulePath = '../../packages/graph-db/src/browser-graph.js';
  const adapter = await import(modulePath) as { createBrowserGraphDatabase(options: { database: SqlPort & { filename: string; backend: string }; uuid: { next(): string }; clock: { now(): number } }): Promise<GraphDatabase> };
  return adapter.createBrowserGraphDatabase({ database: { ...port, filename, backend: 'sqlite-wasm-opfs-sahpool' }, uuid: { next: id }, clock: { now: () => 1 } });
}

it('PR09 identical SQLite core preserves raw revision zero reports replay rollback and listener isolation', async () => {
  const p = driver(); const graph = portable(p.port); const uuid = id(); const operationId = id();
  const node = db.createGraphDatabase({ path: ':memory:', uuid: { next: id }, clock: { now: () => 1 } });
  try {
    expect(graph.revision).toBe(0); expect(graph.schemaVersion).toBe(node.schemaVersion);
    const input = { operationId, source: 'editor', assertions: [{ kind: 'entity.create', uuid }, { kind: 'fact.set', entity: uuid, attribute: ':user/text', value: 'Надёжно' }] };
    expect(await graph.transact(input)).toEqual(await node.transact(input)); expect(await graph.scan(['*'])).toEqual(await node.scan(['*']));
    expect(await graph.transact(input)).toEqual(await node.transact(input)); expect(graph.revision).toBe(1);
    await expect(graph.transact({ ...input, source: 'sync' })).rejects.toThrow('already used with different input');
    const before = await graph.scan(['*']); p.setReject(true);
    await expect(graph.transact({ operationId: id(), source: 'editor', assertions: [{ kind: 'fact.set', entity: uuid, attribute: ':user/text', value: 'Не коммитить' }] })).rejects.toThrow('INJECTED_SQL_FAILURE');
    expect(await graph.scan(['*'])).toEqual(before); expect(graph.revision).toBe(1); p.setReject(false);
    graph.subscribePostCommit(() => { throw new Error('listener'); }); await graph.transact({ operationId: id(), source: 'editor', assertions: [{ kind: 'fact.set', entity: uuid, attribute: ':user/flag', value: true }] });
    expect(graph.revision).toBe(2); expect(graph.listenerFailures.at(-1)?.message).toBe('listener');
  } finally { await graph.close(); await node.close(); }
});

it('PR09 prototype adoption retains exact UUID title bytes and revision floor then never reimports stale tables', async () => {
  const path = pathFor(); const seed = driver(path); const uuid = id(); const title = '  До перехода — без обрезки  ';
  seed.execute('CREATE TABLE tessera_browser_pages_v1(uuid TEXT PRIMARY KEY,title TEXT NOT NULL); CREATE TABLE tessera_browser_meta_v1(key TEXT PRIMARY KEY,value INTEGER NOT NULL)');
  seed.sqlite.prepare('INSERT INTO tessera_browser_pages_v1 VALUES (?,?)').run(uuid, title); seed.sqlite.prepare('INSERT INTO tessera_browser_meta_v1 VALUES (?,?)').run('revision', 7);
  const graph = await adopted(seed.port, path);
  try {
    expect(graph.revision).toBe(8); expect((await graph.pull(['*'], uuid))).toMatchObject({ status: 'found', entity: { uuid, attributes: { ':outliner/content': [title] } } });
    expect(seed.port.select('SELECT * FROM tessera_browser_pages_v1')).toEqual([{ uuid, title }]);
    await graph.transact({ operationId: id(), source: 'editor', assertions: [{ kind: 'fact.replace', entity: uuid, attribute: ':outliner/content', value: 'Новая версия' }] });
  } finally { await graph.close(); }
  const reopen = driver(path); const next = await adopted(reopen.port, path);
  try { expect(next.revision).toBe(9); expect(await next.pull(['*'], uuid)).toMatchObject({ entity: { attributes: { ':outliner/content': ['Новая версия'] } } }); }
  finally { await next.close(); }
});

it('PR09 corrupt prototype fails without import marker overwritten rows or fake readiness', async () => {
  const path = pathFor(); const seed = driver(path);
  seed.execute('CREATE TABLE tessera_browser_pages_v1(uuid TEXT PRIMARY KEY,title TEXT NOT NULL); CREATE TABLE tessera_browser_meta_v1(key TEXT PRIMARY KEY,value INTEGER NOT NULL)');
  seed.sqlite.prepare('INSERT INTO tessera_browser_pages_v1 VALUES (?,?)').run('broken', 'Не стирать'); seed.sqlite.prepare('INSERT INTO tessera_browser_meta_v1 VALUES (?,?)').run('revision', 7);
  await expect(adopted(seed.port, path)).rejects.toThrow(/ADOPTION|UUID/);
  // Reopen rather than assume failed factory keeps its connection alive.
  try { seed.port.close(); } catch { /* a failed factory may already close it */ }
  const check = new DatabaseSync(path);
  try { expect(check.prepare('SELECT * FROM tessera_browser_pages_v1').all()).toEqual([{ uuid: 'broken', title: 'Не стирать' }]);
    expect(check.prepare('SELECT value FROM tessera_browser_meta_v1 WHERE key=?').get('revision')).toEqual({ value: 7 });
  } finally { check.close(); }
});

it('PR09 failed adoption transaction retains prototype and reopen retries complete import once', async () => {
  const path = pathFor(); const seed = driver(path); const uuid = id();
  seed.execute('CREATE TABLE tessera_browser_pages_v1(uuid TEXT PRIMARY KEY,title TEXT NOT NULL); CREATE TABLE tessera_browser_meta_v1(key TEXT PRIMARY KEY,value INTEGER NOT NULL)');
  seed.sqlite.prepare('INSERT INTO tessera_browser_pages_v1 VALUES (?,?)').run(uuid, 'Старые данные'); seed.sqlite.prepare('INSERT INTO tessera_browser_meta_v1 VALUES (?,?)').run('revision', 3);
  seed.setReject(true); await expect(adopted(seed.port, path)).rejects.toThrow('INJECTED_SQL_FAILURE');
  try { seed.port.close(); } catch { /* failed adapter may close its connection */ }
  const recovered = driver(path); const graph = await adopted(recovered.port, path);
  try { expect(graph.revision).toBe(4); expect(await graph.pull(['*'], uuid)).toMatchObject({ status: 'found', entity: { attributes: { ':outliner/content': ['Старые данные'] } } });
    expect(recovered.port.select('SELECT * FROM tessera_browser_pages_v1')).toEqual([{ uuid, title: 'Старые данные' }]);
  } finally { await graph.close(); }
});
