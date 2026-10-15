import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { After, Given, When, Then } from '@cucumber/cucumber';
import { startEditorHost } from '../../../packages/desktop-cli-runtime/src/editor-host.js';
import { createEditorRuntime } from '../../../packages/graph-worker/src/editor-runtime.js';
import * as workerApi from '../../../packages/graph-worker/src/index.js';
import * as clientApi from '../../../packages/graph-client/src/index.js';
import * as sessionApi from '../../../apps/web/src/session.js';
import type { SessionPayload } from '../../../apps/web/src/session.js';
import { createGraphDatabase } from '../../../packages/graph-db/src/index.js';
import type { GraphDatabase } from '../../../packages/graph-db/src/index.js';
import { projectJournalRegistry, plainTextToDocument } from '../../../packages/domain/src/index.js';
import type { EditorSnapshot } from '../../../packages/domain/src/index.js';

type Runtime = ReturnType<typeof createEditorRuntime>;
type ObjectValue = Record<string, unknown>;
interface Context { begin(scope: unknown): number; accept(generation: number, raw: unknown): boolean; snapshot(): unknown; }
interface World {
  rt?: Runtime; graph?: GraphDatabase; path?: string; graphId?: string; before?: EditorSnapshot; facts?: unknown;
  command?: ObjectValue; request?: ObjectValue; answer?: ObjectValue; views?: ObjectValue[]; failure?: unknown;
  a?: string; b?: string; c?: string; context?: Context; generation?: number; good?: unknown; publications?: number;
  session?: SessionPayload; restored?: SessionPayload; document?: unknown; intent?: ObjectValue; ack?: SessionPayload; persistence?: ObjectValue;
  sqlite?: DatabaseSync; adapterGraph?: GraphDatabase; adaptedUuid?: string; initialIdentity?: ObjectValue; reopenedIdentity?: ObjectValue;
  injectFailure?: (value: boolean) => void;
  hosts?: Awaited<ReturnType<typeof startEditorHost>>[]; hostRevision?: number; hostBlock?: string; hostSearch?: unknown[];
}
const id = randomUUID;
const pathFor = () => join(mkdtempSync(join(tmpdir(), 'tessera-runtime-bdd-')), 'graph.sqlite');
function object(value: unknown): ObjectValue { assert.ok(value && typeof value === 'object' && !Array.isArray(value)); return value as ObjectValue; }
function array(value: unknown): ObjectValue[] { assert.ok(Array.isArray(value)); return value.map(object); }
function rt(w: World): Runtime { assert.ok(w.rt); return w.rt; }
function capture(kind: 'note' | 'meeting' | 'task' = 'note', projects: string[] = []): ObjectValue {
  return { kind: 'event.create', uuid: id(), eventKind: kind, recordingDate: '2031-03-19', projects, notesRoot: id(), body: id(), ...(kind === 'meeting' ? { minutesRoot: id(), minutesBody: id() } : {}) };
}
async function open(w: World, seeded = true) {
  w.path = pathFor();
  if (seeded) {
    const graph = createGraphDatabase({ path: w.path, uuid: { next: id }, clock: { now: () => 1 } }); w.graphId = id();
    try { await graph.transact({ operationId: id(), source: 'editor', assertions: [{ kind: 'entity.create', uuid: w.graphId }, { kind: 'fact.set', entity: w.graphId, attribute: ':workspace/identity-version', value: 1 }] }); }
    finally { await graph.close(); }
  }
  w.rt = createEditorRuntime(w.path); w.before = await w.rt.read();
}
async function request(w: World, command: ObjectValue, operationId = id()): Promise<ObjectValue> {
  return { kind: 'workspace.command', protocolVersion: 1, graphId: w.graphId, operationId, expectedRevision: (await rt(w).read()).revision, command };
}
async function run(w: World, command: ObjectValue): Promise<ObjectValue> { return object(await rt(w).execute(await request(w, command))); }
async function project(w: World, name: string, parent?: string): Promise<string> {
  const uuid = id(); await run(w, { kind: 'project.create', uuid, nodeKind: 'project', name, ...(parent ? { parent } : {}) }); return uuid;
}
async function event(w: World): Promise<ObjectValue> { assert.ok(w.command); return object(object(await rt(w).query('workspace.event', { graphId: w.graphId, uuid: w.command.uuid })).event); }
async function journal(w: World, scope: ObjectValue): Promise<ObjectValue> { return object(await rt(w).query('workspace.journal', { graphId: w.graphId, scope, from: '2031-03-19', to: '2031-03-19' })); }
function injected(w: World): Runtime {
  assert.ok(w.graph); const factory = (workerApi as unknown as { createPortableEditorRuntime?: (options: { graph: GraphDatabase; uuid: { next(): string }; fingerprint(text: string): Promise<string> }) => Runtime }).createPortableEditorRuntime;
  assert.equal(typeof factory, 'function', 'Portable runtime capability unavailable (setup RED)');
  let fails = false; w.injectFailure = value => { fails = value; };
  const graph = new Proxy(w.graph, { get(target, key) {
    if (key === 'transact') return (input: unknown) => fails ? Promise.reject(new Error('INJECTED_PRECOMMIT_FAILURE')) : target.transact(input);
    const value: unknown = Reflect.get(target, key); return typeof value === 'function' ? value.bind(target) : value;
  } });
  return factory!({ graph, uuid: { next: id }, fingerprint: async text => createHash('sha256').update(text).digest('hex') });
}
async function readyInjected(w: World) {
  w.graph = createGraphDatabase({ path: ':memory:', uuid: { next: id }, clock: { now: () => 1 } }); w.rt = injected(w);
  const identity = object(await w.rt.query('workspace.identity', {})); w.graphId = String(identity.graphId); w.before = await w.rt.read();
}
const emptySession = (): SessionPayload => ({ version: 1, pageId: null, collapsed: [], selected: [], maxBlock: null, scrollY: 0, focus: null, drafts: [] });

Given('a ready graph with no project schema', async function(this: World) { await open(this); assert.equal(this.before!.pages.length, 0); });
When('a dated note is captured with explicit event notes and body UUIDs', async function(this: World) {
  this.command = capture(); this.request = await request(this, this.command); this.answer = object(await rt(this).execute(this.request));
});
Then('its page notes root and body must be visible at one new revision', async function(this: World) {
  assert.ok(this.command); assert.ok(this.before); const state = await rt(this).read(); assert.equal(state.revision, this.before.revision + 1);
  assert.equal(state.pages.filter(p => p.uuid === this.command!.uuid).length, 1);
  assert.equal(state.blocks.find(b => b.uuid === this.command!.notesRoot)?.parent, this.command.uuid);
  assert.equal(state.blocks.find(b => b.uuid === this.command!.body)?.parent, this.command.notesRoot);
  assert.equal(state.blocks.find(b => b.uuid === this.command!.body)?.page, this.command.uuid);
  assert.equal(object(this.answer!.snapshot).revision, state.revision);
});

Given('a committed capture whose acknowledgement was lost', async function(this: World) {
  await open(this); this.command = capture(); this.request = await request(this, this.command); await rt(this).execute(this.request); this.before = await rt(this).read();
});
When('its exact operation is replayed after worker restart', async function(this: World) {
  await rt(this).close(); this.rt = createEditorRuntime(this.path!); this.answer = object(await this.rt.execute(this.request));
});
Then('the original event and body must exist once without another revision', async function(this: World) {
  const state = await rt(this).read(); assert.equal(state.revision, this.before!.revision); assert.equal(this.answer!.outcome, 'replayed');
  assert.equal(state.pages.filter(p => p.uuid === this.command!.uuid).length, 1); assert.equal(state.blocks.filter(b => b.uuid === this.command!.body).length, 1);
});
Then('a changed payload with its operation identity must reject without mutation', async function(this: World) {
  const before = await rt(this).read(); await assert.rejects(rt(this).execute({ ...this.request, command: { ...this.command, displayTitle: 'Conflict' } }), /CONFLICT/);
  assert.deepEqual(await rt(this).read(), before);
});

Given('one meeting with saved notes linked to projects A and B', async function(this: World) {
  await open(this); this.a = await project(this, 'A'); this.b = await project(this, 'B'); this.command = capture('meeting', [this.a, this.b]); await run(this, this.command);
  await rt(this).execute({ operationId: id(), revision: (await rt(this).read()).revision, command: { kind: 'block.update', uuid: this.command.body, content: 'Единые заметки' } }); this.before = await rt(this).read();
});
When('the general journal and both project journals are read', async function(this: World) {
  this.views = [await journal(this, { kind: 'all' }), await journal(this, { kind: 'project', uuid: this.a }), await journal(this, { kind: 'project', uuid: this.b })];
});
Then('all journals must reference the same event and canonical saved body', function(this: World) {
  for (const view of this.views!) { assert.deepEqual(array(view.rows).map(r => r.eventUuid), [this.command!.uuid]);
    assert.equal(view.revision, this.before!.revision); assert.equal(object(view.snapshot).revision, view.revision);
    const block = array(object(view.snapshot).blocks).find(b => b.uuid === this.command!.body); assert.equal(block?.page, this.command!.uuid); assert.equal(block?.content, 'Единые заметки');
    assert.ok(!JSON.stringify(view.rows).includes('Единые заметки'));
  }
});
Then('reading must leave the graph revision unchanged', async function(this: World) { assert.deepEqual(await rt(this).read(), this.before); });

Given('a foreign pending capture with a latest draft matching a live UUID in this graph', function(this: World) {
  const command = capture(); this.graphId = id(); this.intent = { kind: 'workspace.command', protocolVersion: 1, graphId: id(), operationId: id(), expectedRevision: 1, command };
  this.document = plainTextToDocument('Последняя полная мысль'); this.session = { ...emptySession(), focus: { uuid: String(command.body), offset: 3 }, drafts: [{ uuid: String(command.body), document: this.document }], pendingWorkspaceOperations: [this.intent] } as SessionPayload;
});
When('its session is restored against this graph', function(this: World) {
  const decoded = sessionApi.decodeSession(JSON.parse(sessionApi.encodeSession(this.session!))); assert.ok(decoded);
  const filter = sessionApi.filterSession as (payload: SessionPayload, live: { pages: Set<string>; blocks: Set<string> }, context: { graphId: string }) => SessionPayload;
  this.restored = filter(decoded, { pages: new Set(), blocks: new Set([this.session!.drafts[0]!.uuid]) }, { graphId: this.graphId! });
});
Then('the complete draft must remain copyable but cannot receive focus or automatic flush', function(this: World) {
  assert.deepEqual(this.restored!.drafts, this.session!.drafts); assert.equal(this.restored!.focus, null);
  assert.deepEqual(object(this.restored).recoveryDraftUuids, [this.session!.drafts[0]!.uuid]); assert.equal(this.restored!.drafts.length, 1);
});

Given('a new graph file without runtime identity', function(this: World) { this.path = pathFor(); this.rt = createEditorRuntime(this.path); });
When('runtime readiness is obtained and the file is reopened', async function(this: World) {
  this.initialIdentity = object(await rt(this).query('workspace.identity', {})); await rt(this).close(); this.rt = createEditorRuntime(this.path!); this.reopenedIdentity = object(await this.rt.query('workspace.identity', {}));
});
Then('the same graph UUID and revision one must be returned without feature schema', async function(this: World) {
  assert.deepEqual(this.reopenedIdentity, this.initialIdentity); assert.equal(this.initialIdentity!.revision, 1); assert.match(String(this.initialIdentity!.graphId), /^[0-9a-f-]{36}$/i);
  assert.deepEqual(object(this.initialIdentity!.snapshot).pages, []); await rt(this).close(); delete this.rt;
  const graph = createGraphDatabase({ path: this.path!, uuid: { next: id }, clock: { now: () => 1 } });
  try { assert.equal((await graph.scan(['*'])).some(e => e.attributes[':property/name'] || e.attributes[':class/name']), false); } finally { await graph.close(); }
});

Given('project A was moved to root and a foreign operation made B its child', async function(this: World) {
  await readyInjected(this); this.b = await project(this, 'B'); this.a = await project(this, 'A', this.b); await run(this, { kind: 'project.move', uuid: this.a });
  await this.graph!.transact({ operationId: id(), source: 'editor', assertions: [{ kind: 'fact.set', entity: this.b, attribute: `:property/value/${projectJournalRegistry.parent}`, value: { type: 'entity', uuid: this.a } }] });
  this.before = await rt(this).read(); this.facts = await this.graph!.scan(['*']);
});
When('undo would place A beneath B', async function(this: World) {
  try { await rt(this).execute({ operationId: id(), revision: this.before!.revision, command: { kind: 'history.undo' } }); } catch (error) { this.failure = error; }
});
Then('the cyclic inverse must reject without changing facts revision or history', async function(this: World) {
  assert.match(String(this.failure), /CYCLE|HISTORY/); assert.deepEqual(await rt(this).read(), this.before); assert.deepEqual(await this.graph!.scan(['*']), this.facts); assert.equal(this.before!.canUndo, true);
});

Given('a confirmed event context and a newer request for another event', function(this: World) {
  const factory = (clientApi as unknown as { createWorkspaceContext?: (options: { graphId: string; publishSnapshot(snapshot: EditorSnapshot): void }) => Context }).createWorkspaceContext;
  assert.equal(typeof factory, 'function', 'Workspace context capability unavailable (setup RED)'); this.graphId = id(); this.a = id(); this.b = id(); this.publications = 0;
  this.context = factory!({ graphId: this.graphId, publishSnapshot: () => { this.publications!++; } });
  const first = this.context.begin({ kind: 'event', uuid: this.a }); this.context.accept(first, contextFrame(this, this.a)); this.good = this.context.snapshot(); this.generation = this.context.begin({ kind: 'event', uuid: this.b });
});
function contextFrame(w: World, uuid: string): ObjectValue { return { protocolVersion: 1, graphId: w.graphId, revision: 4, scope: { kind: 'event', uuid }, status: 'absent', snapshot: { revision: 4, pages: [], blocks: [], canUndo: false, canRedo: false } }; }
When('a late old-scope reply and a foreign graph reply arrive', function(this: World) {
  assert.equal(this.context!.accept(this.generation! - 1, contextFrame(this, this.a!)), false);
  assert.throws(() => this.context!.accept(this.generation!, { ...contextFrame(this, this.b!), graphId: id() }));
});
Then('the confirmed immutable context must remain without another graph publication', function(this: World) { assert.equal(this.context!.snapshot(), this.good); assert.ok(Object.isFrozen(this.good)); assert.equal(this.publications, 1); });

Given('a task recorded scheduled and due on the same date', async function(this: World) {
  await open(this); this.command = capture('task'); await run(this, this.command); await run(this, { kind: 'event.task-set', uuid: this.command.uuid, scheduled: '2031-03-19', deadline: '2031-03-19' }); this.before = await rt(this).read();
});
When('its dated journal projection is read', async function(this: World) { this.answer = await journal(this, { kind: 'all' }); });
Then('one event date row must carry Recorded Start and Due roles without a day write', async function(this: World) {
  const rows = array(this.answer!.rows); assert.equal(rows.length, 1); assert.equal(rows[0]!.eventUuid, this.command!.uuid); assert.equal(rows[0]!.date, '2031-03-19'); assert.deepEqual(rows[0]!.roles, ['Recorded', 'Start', 'Due']);
  assert.deepEqual(await rt(this).read(), this.before); assert.equal(this.before!.pages.filter(p => p.journalDate).length, 0);
});

Given('a prototype SQLite page with exact title bytes and revision seven', function(this: World) {
  this.path = pathFor(); this.sqlite = new DatabaseSync(this.path); this.adaptedUuid = id();
  this.sqlite.exec('CREATE TABLE tessera_browser_pages_v1(uuid TEXT PRIMARY KEY,title TEXT NOT NULL); CREATE TABLE tessera_browser_meta_v1(key TEXT PRIMARY KEY,value INTEGER NOT NULL)');
  this.sqlite.prepare('INSERT INTO tessera_browser_pages_v1 VALUES (?,?)').run(this.adaptedUuid, '  Исходная страница  '); this.sqlite.prepare('INSERT INTO tessera_browser_meta_v1 VALUES (?,?)').run('revision', 7);
});
async function adopt(w: World): Promise<GraphDatabase> {
  const sqlite = w.sqlite!; const select = (sql: string, bind: readonly (string | number | null)[] = []) => sqlite.prepare(sql).all(...bind);
  const port = { filename: w.path!, backend: 'sqlite-wasm-opfs-sahpool', select,
    transaction<T>(work: (p: { select: typeof select; execute(sql: string, bind?: readonly (string | number | null)[]): void }) => T): T {
      sqlite.exec('BEGIN IMMEDIATE'); try { const result = work({ select, execute(sql, bind = []) { bind.length ? sqlite.prepare(sql).run(...bind) : sqlite.exec(sql); } }); sqlite.exec('COMMIT'); return result; } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    }, close() { sqlite.close(); delete w.sqlite; } };
  const modulePath = '../../../packages/graph-db/src/browser-graph.js'; const api = await import(modulePath) as { createBrowserGraphDatabase(options: unknown): Promise<GraphDatabase> };
  return api.createBrowserGraphDatabase({ database: port, uuid: { next: id }, clock: { now: () => 1 } });
}
When('the browser adapter adopts the page and reopens its storage', async function(this: World) {
  this.adapterGraph = await adopt(this); assert.equal(this.adapterGraph.revision, 8); await this.adapterGraph.close(); delete this.adapterGraph; this.sqlite = new DatabaseSync(this.path!); this.adapterGraph = await adopt(this);
});
Then('the original UUID title and revision eight must persist without repeated adoption', async function(this: World) {
  assert.equal(this.adapterGraph!.revision, 8); const node = await this.adapterGraph!.pull(['*'], this.adaptedUuid); assert.equal(node.status, 'found');
  if (node.status === 'found') assert.deepEqual(node.entity.attributes[':outliner/content'], ['  Исходная страница  ']);
  assert.equal(this.sqlite!.prepare('SELECT title FROM tessera_browser_pages_v1 WHERE uuid=?').get(this.adaptedUuid!)?.title, '  Исходная страница  ');
});

Given('a saved event without the new topic', async function(this: World) { await open(this); this.command = capture(); await run(this, this.command); this.a = id(); this.before = await rt(this).read(); });
When('a new initiative is created and linked to that event', async function(this: World) { await run(this, { kind: 'event.create-topic', uuid: this.command!.uuid, projectUuid: this.a, nodeKind: 'initiative', name: 'Новая тема' }); });
Then('the initiative and association must appear together at one new revision', async function(this: World) {
  const after = await rt(this).read(); assert.equal(after.revision, this.before!.revision + 1); assert.equal(after.pages.find(p => p.uuid === this.a)?.content, 'Новая тема'); assert.deepEqual((await event(this)).projects, [this.a]);
});

Given('a ready owner with an injected precommit storage failure', async function(this: World) { await readyInjected(this); this.command = capture(); this.request = await request(this, this.command); this.facts = await this.graph!.scan(['*']); this.injectFailure!(true); });
When('capture fails and the same operation is retried after storage recovery', async function(this: World) {
  await assert.rejects(rt(this).execute(this.request), /INJECTED_PRECOMMIT_FAILURE/); assert.deepEqual(await this.graph!.scan(['*']), this.facts); assert.deepEqual(await rt(this).read(), this.before);
  this.injectFailure!(false); this.answer = object(await rt(this).execute(this.request));
});
Then('the failed attempt must leave no partial data and the retry must commit once', async function(this: World) {
  const after = await rt(this).read(); assert.equal(after.revision, this.before!.revision + 1); assert.equal(after.canUndo, true); assert.equal(after.pages.filter(p => p.uuid === this.command!.uuid).length, 1);
  assert.equal(object(this.answer!.snapshot).revision, after.revision);
});

Given('a pending capture and a newer document of its body UUID', function(this: World) {
  this.command = capture(); this.intent = { kind: 'workspace.command', protocolVersion: 1, graphId: id(), operationId: id(), expectedRevision: 1, command: this.command };
  this.document = plainTextToDocument('Документ новее подтверждения'); this.session = { ...emptySession(), drafts: [{ uuid: String(this.command.body), document: this.document }], pendingWorkspaceOperations: [this.intent] } as SessionPayload;
});
When('the old acknowledgement arrives and session storage throws', function(this: World) {
  const api = sessionApi as unknown as { acknowledgeWorkspaceOperation?: (payload: SessionPayload, operationId: string) => SessionPayload; persistSession?: (payload: SessionPayload, port: { write(key: string, value: string): void }) => ObjectValue };
  assert.equal(typeof api.acknowledgeWorkspaceOperation, 'function', 'ACK codec unavailable (setup RED)'); assert.equal(typeof api.persistSession, 'function', 'Storage port unavailable (setup RED)');
  this.ack = api.acknowledgeWorkspaceOperation!(this.session!, String(this.intent!.operationId)); this.persistence = api.persistSession!(this.ack, { write() { throw new Error('QuotaExceededError'); } });
});
Then('the newer document must remain once and persistence failure must retain the memory payload', function(this: World) {
  assert.deepEqual(this.ack!.drafts, this.session!.drafts); assert.equal(this.ack!.drafts.length, 1); assert.deepEqual(object(this.ack).pendingWorkspaceOperations, []);
  assert.equal(this.persistence!.ok, false); assert.equal(this.persistence!.payload, this.ack); assert.match(String(this.persistence!.error), /QuotaExceededError/); assert.ok(!JSON.stringify(this.intent).includes('document'));
});

Given('removal of A became stale after C was added to an event linked to A and B', async function(this: World) {
  await open(this); this.a = await project(this, 'A'); this.b = await project(this, 'B'); this.c = await project(this, 'C'); this.command = capture('note', [this.a, this.b]); await run(this, this.command);
  this.request = await request(this, { kind: 'event.project.remove', uuid: this.command.uuid, projectUuid: this.a }); await run(this, { kind: 'event.project.add', uuid: this.command.uuid, projectUuid: this.c });
  this.before = await rt(this).read(); await assert.rejects(rt(this).execute(this.request), /STALE/); assert.deepEqual(await rt(this).read(), this.before);
});
When('the same removal intent is retried against the refreshed revision', async function(this: World) { this.answer = object(await rt(this).execute({ ...this.request, expectedRevision: this.before!.revision })); });
Then('only A must be removed while B C and canonical content remain', async function(this: World) {
  assert.deepEqual((await event(this)).projects, [this.b, this.c].sort()); const after = await rt(this).read(); assert.equal(after.revision, this.before!.revision + 1);
  assert.deepEqual(after.blocks.filter(b => b.page === this.command!.uuid), this.before!.blocks.filter(b => b.page === this.command!.uuid));
});
Then('removing the absent valid association again must commit nothing', async function(this: World) { const before = await rt(this).read(); await run(this, object(this.request!.command)); assert.deepEqual(await rt(this).read(), before); });

Given('an event was renamed and a foreign page occupies its former title', async function(this: World) {
  await readyInjected(this); this.command = { ...capture(), displayTitle: 'Прежнее название' }; await run(this, this.command);
  await run(this, { kind: 'event.rename', uuid: this.command.uuid, displayTitle: 'Новое название' }); this.a = id();
  await this.graph!.transact({ operationId: id(), source: 'editor', assertions: [{ kind: 'entity.create', uuid: this.a },
    { kind: 'fact.set', entity: this.a, attribute: ':outliner/kind', value: 'page' }, { kind: 'fact.set', entity: this.a, attribute: ':outliner/content', value: 'ПРЕЖНЕЕ НАЗВАНИЕ' }] });
  this.before = await rt(this).read(); this.facts = await this.graph!.scan(['*']);
});
When('undo would restore the occupied event title', async function(this: World) {
  await assert.rejects(rt(this).execute({ operationId: id(), revision: this.before!.revision, command: { kind: 'history.undo' } }), /COLLISION|HISTORY/);
});
Then('the colliding inverse must reject and retain the event title foreign page and history', async function(this: World) {
  assert.deepEqual(await rt(this).read(), this.before); assert.deepEqual(await this.graph!.scan(['*']), this.facts);
  assert.equal((await event(this)).displayTitle, 'Новое название'); assert.equal(this.before!.pages.find(p => p.uuid === this.a)?.content, 'ПРЕЖНЕЕ НАЗВАНИЕ'); assert.equal(this.before!.canUndo, true);
});
Given('stored project parent references form a cycle', async function(this: World) {
  await readyInjected(this); this.a = await project(this, 'A'); this.b = await project(this, 'B', this.a);
  await this.graph!.transact({ operationId: id(), source: 'editor', assertions: [{ kind: 'fact.set', entity: this.a, attribute: `:property/value/${projectJournalRegistry.parent}`, value: { type: 'entity', uuid: this.b } }] });
  this.before = await rt(this).read(); this.facts = await this.graph!.scan(['*']);
});
When('the project tree and descendant journal are read', async function(this: World) {
  await assert.rejects(rt(this).query('workspace.projects.tree', { graphId: this.graphId }), /CYCLE/);
  await assert.rejects(journal(this, { kind: 'project', uuid: this.a, includeDescendants: true }), /CYCLE/);
});
Then('both projections must reject without changing the accessible canonical pages', async function(this: World) {
  assert.deepEqual(await rt(this).read(), this.before); assert.deepEqual(await this.graph!.scan(['*']), this.facts);
  assert.ok(this.before!.pages.some(p => p.uuid === this.a)); assert.ok(this.before!.pages.some(p => p.uuid === this.b));
});

After({ tags: '@runtime-carrier' }, async function(this: World) { await this.rt?.close(); await this.adapterGraph?.close(); if (this.sqlite) this.sqlite.close(); if (this.graph && !this.rt) await this.graph.close(); });

Given('a real editor host and a reused client with searchable content', async function(this: World) {
  const path = pathFor(); this.hosts = []; const owner = await startEditorHost({ path }); this.hosts.push(owner); this.hosts.push(await startEditorHost({ path }));
  const ready = await owner.request(null);
  const page = await owner.request({ operationId: id(), revision: ready.snapshot.revision, command: { kind: 'page.create', title: 'Legacy search' } });
  const block = await owner.request({ operationId: id(), revision: page.snapshot.revision, command: { kind: 'block.insert', parent: page.focus, content: 'retainedquery' } });
  assert.ok(block.focus); this.hostRevision = block.snapshot.revision; this.hostBlock = block.focus;
});
When('both clients search through the retained request method', async function(this: World) {
  this.hostSearch = [];
  for (const host of this.hosts!) this.hostSearch.push(await host.request({ kind: 'query', name: 'search.keyword', input: { term: 'retainedquery' } }));
});
Then('both must receive the same canonical block without a graph commit', async function(this: World) {
  for (const result of this.hostSearch!) assert.deepEqual(result, [{ uuid: this.hostBlock, score: 2 }]);
  for (const host of this.hosts!) assert.equal((await host.request(null)).snapshot.revision, this.hostRevision);
});
After({ tags: '@runtime-carrier' }, async function(this: World) { for (const host of this.hosts?.reverse() ?? []) await host.close(); });
