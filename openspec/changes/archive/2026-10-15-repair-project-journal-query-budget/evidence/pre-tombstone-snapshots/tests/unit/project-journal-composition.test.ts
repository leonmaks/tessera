import { expect, it } from 'vitest';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { createOutliner } from '../../packages/outliner/src/index.js';
import type { OutlinerGraph, OutlinerSnapshot } from '../../packages/outliner/src/index.js';
import { asUUID } from '../../packages/domain/src/index.js';
import type { TransactionAssertion } from '../../packages/domain/src/index.js';

type Step = { kind: 'page.create'; uuid: string; content: string }
  | { kind: 'block.insert'; uuid: string; input: { content: string; position: { kind: 'last-child'; parent: string } } }
  | { kind: 'block.move'; uuid: string; position: { kind: 'last-child'; parent: string } }
  | { kind: 'block.update'; uuid: string; content: string };
interface Intent { operationId: string; steps: Step[]; effects: TransactionAssertion[]; retainedEffects?: TransactionAssertion[]; }
interface Prepared { snapshot: OutlinerSnapshot; commit(): Promise<void>; }
const id = (n: number) => asUUID(`10000000-0000-4000-8000-${n.toString().padStart(12, '0')}`);
async function prepare(s: ReturnType<typeof setup>, input: Intent): Promise<Prepared> {
  const service = s.outliner as unknown as { prepareComposition?: (input: unknown) => Promise<Prepared> };
  if (!service.prepareComposition) throw new Error('Preparation capability not installed; not admission behavioral RED');
  return service.prepareComposition(input);
}
function creation(): Intent {
  return { operationId: id(50), steps: [
    { kind: 'page.create', uuid: id(1), content: 'Event' },
    { kind: 'block.insert', uuid: id(2), input: { content: 'Notes', position: { kind: 'last-child', parent: id(1) } } },
    { kind: 'block.insert', uuid: id(3), input: { content: 'Text', position: { kind: 'last-child', parent: id(2) } } },
  ], effects: [{ kind: 'fact.set', entity: id(1), attribute: ':property/value/date', value: '2031-03-19' }] };
}

function setup() {
  let count = 0;
  const uuid = { next: () => `00000000-0000-4000-8000-${(++count).toString().padStart(12, '0')}` };
  const graph = createGraphDatabase({ path: ':memory:', uuid, clock: { now: () => 1 } });
  let reject = false;
  const port: OutlinerGraph = { scan: pattern => graph.scan(pattern), transact: input => {
    if (reject) return Promise.reject(new Error('injected before commit'));
    return graph.transact(input);
  } };
  return { graph, outliner: createOutliner({ graph: port, uuid }), reject: (value: boolean) => { reject = value; } };
}

it('CO08 failed undo preserves both stacks, committed facts and retryability', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P');
    const b = await s.outliner.insertBlock({ content: 'Before', position: { kind: 'last-child', parent: p.uuid } });
    await s.outliner.updateBlock(b.uuid, 'After');
    const facts = await s.graph.scan(['*']); const revision = s.graph.revision;
    const history = s.outliner.history();
    s.reject(true);
    await expect(s.outliner.undo()).rejects.toThrow('injected before commit');
    expect(s.outliner.history()).toEqual(history);
    expect(await s.graph.scan(['*'])).toEqual(facts); expect(s.graph.revision).toBe(revision);
    s.reject(false); await s.outliner.undo();
    expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('Before');
  } finally { await s.graph.close(); }
});

it('CO08 failed redo preserves both stacks and can retry the same semantic inverse', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P');
    const b = await s.outliner.insertBlock({ content: 'Before', position: { kind: 'last-child', parent: p.uuid } });
    await s.outliner.updateBlock(b.uuid, 'After'); await s.outliner.undo();
    const facts = await s.graph.scan(['*']); const revision = s.graph.revision;
    const history = s.outliner.history(); s.reject(true);
    await expect(s.outliner.redo()).rejects.toThrow('injected before commit');
    expect(s.outliner.history()).toEqual(history);
    expect(await s.graph.scan(['*'])).toEqual(facts); expect(s.graph.revision).toBe(revision);
    s.reject(false); await s.outliner.redo();
    expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('After');
  } finally { await s.graph.close(); }
});

it('CO09 conflicting foreign content cannot be overwritten or consume undo history', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P');
    const b = await s.outliner.insertBlock({ content: 'Before', position: { kind: 'last-child', parent: p.uuid } });
    await s.outliner.updateBlock(b.uuid, 'After');
    await s.graph.transact({ operationId: asUUID('10000000-0000-4000-8000-000000000001'), source: 'sync',
      assertions: [{ kind: 'fact.replace', entity: b.uuid, attribute: ':outliner/content', value: 'Foreign' }] });
    const facts = await s.graph.scan(['*']); const revision = s.graph.revision; const history = s.outliner.history();
    await expect(s.outliner.undo()).rejects.toThrow('HISTORY_CONFLICT');
    expect(s.outliner.history()).toEqual(history);
    expect(await s.graph.scan(['*'])).toEqual(facts); expect(s.graph.revision).toBe(revision);
  } finally { await s.graph.close(); }
});

it('CO01 isolated candidate exposes structure without committing and freezes the intent', async () => {
  const s = setup();
  try {
    const input = creation(); const facts = await s.graph.scan(['*']); const history = s.outliner.history();
    const candidate = await prepare(s, input);
    expect(candidate.snapshot.block(id(3))).toMatchObject({ parent: id(2), page: id(1), content: 'Text' });
    expect(await s.graph.scan(['*'])).toEqual(facts); expect(s.graph.revision).toBe(0); expect(s.outliner.history()).toEqual(history);
    input.steps[0] = { kind: 'page.create', uuid: id(4), content: 'Caller mutation' }; input.effects.length = 0;
    await candidate.commit();
    expect((await s.outliner.snapshot()).node(id(1))?.content).toBe('Event');
    expect((await s.graph.pull([':property/value/date'], id(1)))).toMatchObject({ status: 'found', entity: { attributes: { ':property/value/date': ['2031-03-19'] } } });
  } finally { await s.graph.close(); }
});

it('CO02 cycles duplicate UUIDs and structure/retention bypasses leave authority unchanged', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P'); const b = await s.outliner.insertBlock({ content: 'B', position: { kind: 'last-child', parent: p.uuid } });
    const child = await s.outliner.insertBlock({ content: 'C', position: { kind: 'last-child', parent: b.uuid } });
    const cases: Intent[] = [
      { operationId: id(50), steps: [{ kind: 'block.move', uuid: b.uuid, position: { kind: 'last-child', parent: child.uuid } }], effects: [] },
      { operationId: id(50), steps: [{ kind: 'page.create', uuid: p.uuid, content: 'Reuse' }], effects: [] },
      { operationId: id(50), steps: [], effects: [{ kind: 'fact.set', entity: b.uuid, attribute: ':outliner/parent', value: { type: 'entity', uuid: child.uuid } }] },
      { operationId: id(50), steps: [], effects: [], retainedEffects: [{ kind: 'fact.set', entity: b.uuid, attribute: ':project/member', value: true }] },
      { operationId: id(50), steps: [], effects: [{ kind: 'fact.set', entity: b.uuid, attribute: ':receipt/id', value: 'x' }], retainedEffects: [{ kind: 'fact.set', entity: b.uuid, attribute: ':receipt/id', value: 'y' }] },
    ];
    const facts = await s.graph.scan(['*']); const revision = s.graph.revision; const history = s.outliner.history();
    for (const input of cases) { await expect(prepare(s, input)).rejects.toThrow(); expect(await s.graph.scan(['*'])).toEqual(facts); expect(s.graph.revision).toBe(revision); expect(s.outliner.history()).toEqual(history); }
  } finally { await s.graph.close(); }
});

it('CO03 one complete supplied operation commits once and empty or already committed candidates are no-ops', async () => {
  const s = setup();
  try {
    const reports: unknown[] = []; s.graph.subscribePostCommit(report => { reports.push(report); });
    const candidate = await prepare(s, creation()); await candidate.commit(); await candidate.commit();
    expect(reports).toHaveLength(1); expect(reports[0]).toMatchObject({ operationId: id(50), revision: 1 });
    expect((await s.outliner.snapshot()).blocks()).toHaveLength(2);
    const history = s.outliner.history();
    await (await prepare(s, { operationId: id(51), steps: [], effects: [] })).commit();
    expect(s.graph.revision).toBe(1); expect(reports).toHaveLength(1); expect(s.outliner.history()).toEqual(history);
  } finally { await s.graph.close(); }
});

it('CO04 failed composed persistence leaves facts and history intact and retries once', async () => {
  const s = setup();
  try {
    const candidate = await prepare(s, creation()); const facts = await s.graph.scan(['*']); const history = s.outliner.history();
    s.reject(true); await expect(candidate.commit()).rejects.toThrow('injected before commit');
    expect(await s.graph.scan(['*'])).toEqual(facts); expect(s.graph.revision).toBe(0); expect(s.outliner.history()).toEqual(history);
    s.reject(false); await candidate.commit(); expect(s.graph.revision).toBe(1);
    const bad = await prepare(s, { operationId: id(51), steps: [], effects: [{ kind: 'fact.set', entity: id(1), attribute: ':test/reference', value: { type: 'entity', uuid: id(99) } }] });
    const committed = await s.graph.scan(['*']);
    await expect(bad.commit()).rejects.toThrow('Referenced entity');
    expect(await s.graph.scan(['*'])).toEqual(committed); expect(s.graph.revision).toBe(1);
  } finally { await s.graph.close(); }
});

it('CO05 changed authority or same-state history invalidates a prepared candidate', async () => {
  const s = setup();
  try {
    const candidate = await prepare(s, creation()); await s.outliner.createPage('Foreign');
    const facts = await s.graph.scan(['*']); const revision = s.graph.revision;
    await expect(candidate.commit()).rejects.toThrow('STALE'); expect(await s.graph.scan(['*'])).toEqual(facts); expect(s.graph.revision).toBe(revision);
    const fresh = await prepare(s, creation()); await s.outliner.renamePage((await s.outliner.snapshot()).pages()[0]!.uuid, 'Changed'); await s.outliner.undo();
    await expect(fresh.commit()).rejects.toThrow('STALE');
  } finally { await s.graph.close(); }
});

it('CO06 content and metadata use one history lane and preserve unrelated foreign facts', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P'); const b = await s.outliner.insertBlock({ content: 'Before', position: { kind: 'last-child', parent: p.uuid } });
    await (await prepare(s, { operationId: id(50), steps: [], effects: [{ kind: 'fact.set', entity: b.uuid, attribute: ':test/project', value: { type: 'entity', uuid: p.uuid } }] })).commit();
    await s.outliner.updateBlock(b.uuid, 'After');
    await s.graph.transact({ operationId: id(51), source: 'sync', assertions: [{ kind: 'fact.set', entity: b.uuid, attribute: ':test/foreign', value: true }] });
    await s.outliner.undo(); expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('Before');
    expect(await s.graph.pull([':test/project'], b.uuid)).toMatchObject({ status: 'found', entity: { attributes: { ':test/project': [{ type: 'entity', uuid: p.uuid }] } } });
    await s.outliner.undo(); expect(await s.graph.pull([':test/project', ':test/foreign'], b.uuid)).toEqual({ status: 'found', entity: { uuid: b.uuid, attributes: { ':test/foreign': [true] } } });
    const history = s.outliner.history(); await s.outliner.updateBlock(b.uuid, 'Before'); expect(s.outliner.history()).toEqual(history);
  } finally { await s.graph.close(); }
});

it('CO07 undo and redo retain system facts and canonical entity UUIDs', async () => {
  const s = setup();
  try {
    const input = creation(); input.retainedEffects = [
      { kind: 'entity.create', uuid: id(20) }, { kind: 'fact.set', entity: id(20), attribute: ':property/name', value: 'Recorded' },
      { kind: 'fact.set', entity: id(1), attribute: ':receipt/creation', value: id(50) },
    ];
    await (await prepare(s, input)).commit(); await s.outliner.undo();
    expect((await s.outliner.snapshot()).node(id(1))).toBeUndefined();
    expect(await s.graph.pull([':receipt/creation', ':property/value/date'], id(1))).toEqual({ status: 'found', entity: { uuid: id(1), attributes: { ':receipt/creation': [id(50)] } } });
    expect(await s.graph.pull([':property/name'], id(20))).toMatchObject({ status: 'found', entity: { attributes: { ':property/name': ['Recorded'] } } });
    await s.outliner.redo(); expect((await s.outliner.snapshot()).blocks().map(b => b.uuid)).toEqual([id(2), id(3)]);
    const count = (await s.graph.scan(['*'])).length; await s.outliner.undo(); await s.outliner.redo(); expect((await s.graph.scan(['*'])).length).toBe(count);
  } finally { await s.graph.close(); }
});

it('CO09 undo of new content refuses unowned incoming references and new entity metadata', async () => {
  const s = setup();
  try {
    const existing = await s.outliner.createPage('Existing'); await (await prepare(s, creation())).commit();
    await s.graph.transact({ operationId: id(51), source: 'sync', assertions: [{ kind: 'fact.set', entity: existing.uuid, attribute: ':test/foreign-ref', value: { type: 'entity', uuid: id(1) } }] });
    const facts = await s.graph.scan(['*']); const history = s.outliner.history();
    await expect(s.outliner.undo()).rejects.toThrow('HISTORY_CONFLICT'); expect(await s.graph.scan(['*'])).toEqual(facts); expect(s.outliner.history()).toEqual(history);
    await s.graph.transact({ operationId: id(52), source: 'sync', assertions: [
      { kind: 'fact.retract', entity: existing.uuid, attribute: ':test/foreign-ref', value: { type: 'entity', uuid: id(1) } },
      { kind: 'fact.set', entity: id(1), attribute: ':test/foreign', value: true },
    ] });
    await expect(s.outliner.undo()).rejects.toThrow('HISTORY_CONFLICT');
  } finally { await s.graph.close(); }
});

it('CO05 concurrent candidates cannot both pass a stale check or corrupt the history lane', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P'); const b = await s.outliner.insertBlock({ content: 'Base', position: { kind: 'last-child', parent: p.uuid } });
    const a = await prepare(s, { operationId: id(50), steps: [{ kind: 'block.update', uuid: b.uuid, content: 'A' }], effects: [] });
    const c = await prepare(s, { operationId: id(51), steps: [{ kind: 'block.update', uuid: b.uuid, content: 'C' }], effects: [] });
    const revision = s.graph.revision;
    const results = await Promise.allSettled([a.commit(), c.commit()]);
    expect(results[0].status).toBe('fulfilled'); expect(results[1].status).toBe('rejected');
    if (results[1].status === 'rejected') expect(String(results[1].reason)).toContain('STALE');
    expect(s.graph.revision).toBe(revision + 1); expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('A');
    await s.outliner.undo(); expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('Base');
    await s.outliner.redo(); expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('A');
  } finally { await s.graph.close(); }
});

it('CO06 concurrent candidate and ordinary content edit retain their actual commit history order', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P'); const b = await s.outliner.insertBlock({ content: 'Base', position: { kind: 'last-child', parent: p.uuid } });
    const candidate = await prepare(s, { operationId: id(50), steps: [{ kind: 'block.update', uuid: b.uuid, content: 'Prepared' }], effects: [] });
    const revision = s.graph.revision;
    await Promise.all([candidate.commit(), s.outliner.updateBlock(b.uuid, 'Later')]);
    expect(s.graph.revision).toBe(revision + 2); expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('Later');
    await s.outliner.undo(); expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('Prepared');
    await s.outliner.undo(); expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('Base');
  } finally { await s.graph.close(); }
});

it('CO08 overlapping undo and redo each consume the correct next entry', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P'); const b = await s.outliner.insertBlock({ content: 'Base', position: { kind: 'last-child', parent: p.uuid } });
    await s.outliner.updateBlock(b.uuid, 'A'); await s.outliner.updateBlock(b.uuid, 'B');
    const revision = s.graph.revision;
    await Promise.all([s.outliner.undo(), s.outliner.undo()]);
    expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('Base'); expect(s.graph.revision).toBe(revision + 2);
    await Promise.all([s.outliner.redo(), s.outliner.redo()]);
    expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('B'); expect(s.graph.revision).toBe(revision + 4);
  } finally { await s.graph.close(); }
});

it('CO05 preparation captures coherent facts and history after a held commit completes', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P'); const b = await s.outliner.insertBlock({ content: 'Base', position: { kind: 'last-child', parent: p.uuid } });
    let release!: () => void, reached!: () => void;
    const hold = new Promise<void>(resolve => { release = resolve; });
    const committed = new Promise<void>(resolve => { reached = resolve; });
    let first = true;
    s.graph.subscribePostCommit(async () => { if (first) { first = false; reached(); await hold; } });
    const candidate = await prepare(s, { operationId: id(50), steps: [{ kind: 'block.update', uuid: b.uuid, content: 'A' }], effects: [] });
    const writing = candidate.commit(); await committed;
    const later = prepare(s, { operationId: id(51), steps: [{ kind: 'block.update', uuid: b.uuid, content: 'B' }], effects: [] });
    release(); await writing; await (await later).commit();
    expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('B');
    await s.outliner.undo(); expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('A');
  } finally { await s.graph.close(); }
});

it('CO05 stale document migration refuses to overwrite content committed during its read', async () => {
  const s = setup();
  try {
    const p = await s.outliner.createPage('P'); const b = await s.outliner.insertBlock({ content: 'Original', position: { kind: 'last-child', parent: p.uuid } });
    const doc = (await s.outliner.snapshot()).block(b.uuid).document!;
    const candidate = await prepare(s, { operationId: id(50), steps: [{ kind: 'block.update', uuid: b.uuid, content: 'Later' }], effects: [] });
    const writing = candidate.commit();
    const restoring = s.outliner.restoreDocuments(new Map([[b.uuid, JSON.stringify(doc)]]));
    await writing;
    await expect(restoring).rejects.toThrow('STALE');
    expect((await s.outliner.snapshot()).block(b.uuid).content).toBe('Later');
  } finally { await s.graph.close(); }
});
