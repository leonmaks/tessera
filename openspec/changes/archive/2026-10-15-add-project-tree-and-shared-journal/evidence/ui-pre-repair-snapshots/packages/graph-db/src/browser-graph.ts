import sqlite3InitModule, { type Sqlite3Static } from '@sqlite.org/sqlite-wasm';
import { asUUID, projectJournalRegistry } from '@tessera-ts/domain';
import type { Clock, UUIDGenerator } from '@tessera-ts/platform';
import type { GraphDatabase } from './contracts.js';
import { openBrowserOpfsDatabase } from './browser-opfs.js';
import type { BrowserOpfsDatabase } from './browser-opfs.js';
import { createSqliteGraphDatabase } from './sqlite-graph-core.js';
import type { SqlGraphPort } from './sqlite-graph-core.js';

let initialized: Promise<Sqlite3Static> | undefined;
/** One module/VFS pool per worker. The low-level OPFS adapter owns its raw handle. */
export async function openBrowserGraphDatabase(options: { graphName: string; uuid: UUIDGenerator; clock: Clock }): Promise<GraphDatabase> {
  const database = await openBrowserOpfsDatabase({ graphName: options.graphName, initialize: () => initialized ??= sqlite3InitModule() });
  return createBrowserGraphDatabase({ database, uuid: options.uuid, clock: options.clock });
}

const marker = ':workspace/browser-adoption-version';
/** Trusted adapter adoption; never exposed as a renderer command or raw transport port. */
export async function createBrowserGraphDatabase(options: { database: BrowserOpfsDatabase; uuid: UUIDGenerator; clock: Clock }): Promise<GraphDatabase> {
  const database = options.database;
  const sql: SqlGraphPort = {
    select: (statement, bind = []) => database.select(statement, [...bind]),
    transaction: work => database.transaction(port => work({ select: (statement, bind = []) => port.select(statement, [...bind]), execute: (statement, bind = []) => port.execute(statement, [...bind]) })),
    close: () => database.close()
  };
  let graph: GraphDatabase | undefined;
  try {
    const tables = new Set(database.select("SELECT name FROM sqlite_master WHERE type='table'").map(row => row.name));
    const oldPages = tables.has('tessera_browser_pages_v1'); const oldMeta = tables.has('tessera_browser_meta_v1');
    if (oldPages !== oldMeta) throw new Error('ADOPTION_TABLES_INVALID');
    let revision = 0;
    if (oldMeta) {
      const values = database.select("SELECT value FROM tessera_browser_meta_v1 WHERE key='revision'"); const raw = values[0]?.value;
      if (values.length !== 1 || typeof raw !== 'number' || !Number.isSafeInteger(raw) || raw < 0) throw new Error('ADOPTION_REVISION_INVALID');
      revision = raw;
    }
    graph = createSqliteGraphDatabase({ sql, path: database.filename, uuid: options.uuid, clock: options.clock, initialRevision: revision });
    const source = await graph.scan(['*']); const markers = source.filter(e => e.attributes[marker]?.length);
    if (markers.length) {
      if (markers.length !== 1 || markers[0]!.attributes[marker]?.length !== 1 || markers[0]!.attributes[marker]?.[0] !== 1 || markers[0]!.attributes[':outliner/kind']) throw new Error('ADOPTION_MARKER_INVALID');
      return graph;
    }
    if (!oldPages) return graph;
    const pages = database.select('SELECT uuid,title FROM tessera_browser_pages_v1 ORDER BY uuid ASC').map(row => {
      const uuid = asUUID(row.uuid); const title = row.title;
      if (typeof title !== 'string' || title.length > 200_000) throw new Error('ADOPTION_TITLE_INVALID');
      return { uuid, title };
    });
    if (pages.length === 0 && revision === 0) return graph;
    if (graph.revision !== revision) throw new Error('ADOPTION_REVISION_CONFLICT');
    const assertions: import('@tessera-ts/domain').TransactionAssertion[] = [];
    for (const page of pages) {
      const existing = source.find(e => e.uuid === page.uuid);
      if (existing) {
        if (existing.attributes[':outliner/kind']?.length !== 1 || existing.attributes[':outliner/kind']?.[0] !== 'page'
          || existing.attributes[':outliner/content']?.length !== 1 || existing.attributes[':outliner/content']?.[0] !== page.title
          || existing.attributes[':outliner/deleted']?.includes(true)) throw new Error('ADOPTION_UUID_CONFLICT');
      } else assertions.push({ kind: 'entity.create', uuid: page.uuid },
        { kind: 'fact.set', entity: page.uuid, attribute: ':outliner/kind', value: 'page' },
        { kind: 'fact.set', entity: page.uuid, attribute: ':outliner/content', value: page.title },
        { kind: 'fact.set', entity: page.uuid, attribute: ':outliner/deleted', value: false });
    }
    const used = new Set([...source.map(e => e.uuid), ...pages.map(p => p.uuid), ...Object.values(projectJournalRegistry)]);
    let markerUuid = asUUID(options.uuid.next()); let attempts = 0;
    while (used.has(markerUuid)) { if (++attempts > 100) throw new Error('ADOPTION_UUID_ALLOCATION_FAILED'); markerUuid = asUUID(options.uuid.next()); }
    assertions.push({ kind: 'entity.create', uuid: markerUuid }, { kind: 'fact.set', entity: markerUuid, attribute: marker, value: 1 });
    await graph.transact({ operationId: asUUID(options.uuid.next()), source: 'editor', assertions });
    return graph;
  } catch (error) { try { if (graph) await graph.close(); else database.close(); } catch { /* preserve adoption failure */ } throw error; }
}
