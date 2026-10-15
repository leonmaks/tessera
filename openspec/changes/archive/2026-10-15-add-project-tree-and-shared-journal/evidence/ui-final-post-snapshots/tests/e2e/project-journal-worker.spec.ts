import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

test('PR09 real browser worker upgrades prototype and persists one shared event through close and reopen', async ({ page }) => {
  await page.goto('/');
  const opfsUrl = '/@fs/' + resolve('packages/graph-db/src/browser-opfs.ts').replaceAll('\\', '/');
  const result = await page.evaluate(async ({ opfsUrl }) => {
    const graphName = `project-journal-${crypto.randomUUID()}`; const oldPage = crypto.randomUUID();
    const fixtureCode = `import { openBrowserOpfsDatabase } from ${JSON.stringify(new URL(opfsUrl, location.href).href)};
      self.onmessage = async ({data}) => { let db; try { db = await openBrowserOpfsDatabase({ graphName: data.graphName });
        db.transaction(sql => { sql.execute('CREATE TABLE tessera_browser_pages_v1(uuid TEXT PRIMARY KEY,title TEXT NOT NULL COLLATE NOCASE UNIQUE)');
          sql.execute('CREATE TABLE tessera_browser_meta_v1(key TEXT PRIMARY KEY,value INTEGER NOT NULL)');
          sql.execute('INSERT INTO tessera_browser_pages_v1 VALUES (?,?)',[data.uuid,'  Исходная страница  ']);
          sql.execute('INSERT INTO tessera_browser_meta_v1 VALUES (?,?)',['revision',7]); }); db.close(); self.postMessage({ok:true});
      } catch(error) { db?.close(); self.postMessage({ok:false,error:String(error)}); } };`;
    const url = URL.createObjectURL(new Blob([fixtureCode], { type: 'text/javascript' })); const fixture = new Worker(url, { type: 'module' });
    const seeded = await new Promise<{ ok: boolean; error?: string }>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('fixture timeout')), 15000); fixture.onmessage = event => { clearTimeout(timer); resolve(event.data); }; fixture.onerror = error => { clearTimeout(timer); reject(new Error(error.message)); };
      fixture.postMessage({ graphName, uuid: oldPage });
    }); fixture.terminate(); URL.revokeObjectURL(url); if (!seeded.ok) throw new Error(seeded.error);
    let worker = new Worker('/src/browser-sqlite.worker.ts', { type: 'module' }); let counter = 0;
    const call = (payload: Record<string, unknown>) => new Promise<Record<string, unknown>>((resolve, reject) => {
      const id = String(++counter); const timer = setTimeout(() => reject(new Error('runtime timeout')), 15000);
      const listener = (event: MessageEvent) => { if (event.data?.id !== id) return; worker.removeEventListener('message', listener); clearTimeout(timer); event.data.ok ? resolve(event.data) : reject(new Error(event.data.error)); };
      worker.addEventListener('message', listener); worker.postMessage({ id, graphName, ...payload });
    });
    const query = async (name: string, input: unknown) => {
      const response = await call({ query: { name, input } });
      if (!response.result || typeof response.result !== 'object') throw new Error('BROWSER_WORKSPACE_QUERY_MISSING: query was ignored instead of returning an authoritative frame');
      return response.result as Record<string, unknown>;
    };
    const identity = await query('workspace.identity', {}); const graphId = identity.graphId;
    const snapshot = identity.snapshot as { pages: { uuid: string; content: string }[]; revision: number };
    const execute = async (command: unknown) => {
      const current = await query('workspace.identity', {});
      return (await call({ command: { kind: 'workspace.command', protocolVersion: 1, graphId, operationId: crypto.randomUUID(), expectedRevision: current.revision, command } })).result as Record<string, unknown>;
    };
    const a = crypto.randomUUID(); const b = crypto.randomUUID(); const e = crypto.randomUUID(); const notes = crypto.randomUUID(); const body = crypto.randomUUID();
    try {
      await execute({ kind: 'project.create', uuid: a, nodeKind: 'project', name: 'A' }); await execute({ kind: 'project.create', uuid: b, nodeKind: 'initiative', name: 'B' });
      const prior = await query('workspace.identity', {}); const capture = { kind: 'workspace.command', protocolVersion: 1, graphId, operationId: crypto.randomUUID(), expectedRevision: prior.revision,
        command: { kind: 'event.create', uuid: e, eventKind: 'note', recordingDate: '2031-03-19', notesRoot: notes, body, projects: [a, b] } };
      const created = (await call({ command: capture })).result as Record<string, unknown>;
      const legacyState = created.snapshot as { revision: number };
      await call({ command: { operationId: crypto.randomUUID(), revision: legacyState.revision, command: { kind: 'block.update', uuid: body, content: 'Сохраняется в OPFS' } } });
      const before = await query('workspace.identity', {}); await call({ close: true }); worker.terminate(); worker = new Worker('/src/browser-sqlite.worker.ts', { type: 'module' });
      const reopened = await query('workspace.identity', {}); const replay = (await call({ command: capture })).result as Record<string, unknown>;
      const views = [];
      for (const uuid of [a, b]) views.push(await query('workspace.journal', { graphId, scope: { kind: 'project', uuid }, from: '2031-03-19', to: '2031-03-19' }));
      return { oldPage, old: snapshot.pages.find(p => p.uuid === oldPage), readyRevision: snapshot.revision, graphId, reopenedGraphId: reopened.graphId,
        beforeRevision: before.revision, afterRevision: reopened.revision, replayOutcome: replay.outcome, replayRevision: replay.revision,
        capturedRevision: created.revision, priorRevision: prior.revision, e, body, views, health: await call({}) };
    } finally { await call({ close: true }); worker.terminate(); }
  }, { opfsUrl });
  expect(result.old).toEqual({ uuid: result.oldPage, kind: 'page', content: '  Исходная страница  ' });
  expect(result.readyRevision).toBe(9); expect(result.reopenedGraphId).toBe(result.graphId); expect(result.afterRevision).toBe(result.beforeRevision);
  expect(result.capturedRevision).toBe(Number(result.priorRevision) + 1); expect(result.replayOutcome).toBe('replayed'); expect(result.replayRevision).toBe(result.beforeRevision);
  for (const view of result.views) {
    expect(view.rows).toEqual([expect.objectContaining({ eventUuid: result.e })]);
    expect(view.snapshot).toMatchObject({ blocks: expect.arrayContaining([expect.objectContaining({ uuid: result.body, page: result.e, content: 'Сохраняется в OPFS' })]) });
  }
  expect(result.health).toMatchObject({ backend: 'sqlite-wasm-opfs-sahpool', rawHandleExposed: false });
});
