import { expect, it } from 'vitest';
import * as domain from '../../packages/domain/src/index.js';
import type { GraphValue, TransactionAssertion, UUID } from '../../packages/domain/src/index.js';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { createOutliner } from '../../packages/outliner/src/index.js';
import type { CompositionStep } from '../../packages/outliner/src/index.js';
import { executePageCreate } from '../../packages/graph-worker/src/portable-page-runtime.js';

const id = (n: number) => domain.asUUID(`23000000-0000-4000-8000-${n.toString().padStart(12, '0')}`);
const reserved = (n: number) => domain.asUUID(`22000000-0000-4000-8000-${n.toString().padStart(12, '0')}`);
const attr = (n: number) => `:property/value/${reserved(n)}`;
interface Context { revision: number; entities: readonly { uuid: UUID; attributes: Readonly<Record<string, readonly GraphValue[]>> }[]; order: { between(left?: string, right?: string): string }; titles: { equal(left: string, right: string): boolean }; }
interface Plan { operationId: UUID; baseRevision: number; steps: readonly CompositionStep[]; effects: readonly TransactionAssertion[]; retainedEffects: readonly TransactionAssertion[]; }
function plan(raw: unknown, context: Context): Plan {
  const api = domain as unknown as { planProjectJournal?: (raw: unknown, context: Context) => Plan };
  if (!api.planProjectJournal) throw new Error('DOMAIN_CAPABILITY_UNAVAILABLE: setup RED, not pre-existing behavioral evidence');
  return api.planProjectJournal(raw, context);
}
const order = { between: (left?: string, right?: string) => ((Number(left ?? 0) + Number(right ?? (Number(left ?? 0) + 2))) / 2).toFixed(12).padStart(30, '0') };
const titles = { equal: (left: string, right: string) => left.localeCompare(right, undefined, { sensitivity: 'accent' }) === 0 };
function setup() {
  let sequence = 900;
  const uuid = { next: () => id(sequence++) };
  const graph = createGraphDatabase({ path: ':memory:', uuid, clock: { now: () => 1 } });
  const outliner = createOutliner({ graph, uuid });
  const context = async (): Promise<Context> => ({ revision: graph.revision, entities: await graph.scan(['*']), order, titles });
  const prepare = async (raw: unknown) => plan(raw, await context());
  const apply = async (raw: unknown) => {
    const p = await prepare(raw); const { baseRevision, ...composition } = p;
    expect(baseRevision).toBe(graph.revision);
    await (await outliner.prepareComposition(composition)).commit(); return p;
  };
  const project = (n: number, nodeKind = 'project', parent?: UUID) => apply({ kind: 'project.create', operationId: uuid.next(), uuid: id(n), name: `Project ${n}`, nodeKind, ...(parent ? { parent } : {}) });
  const event = (eventKind = 'note', projects: UUID[] = []) => apply({ kind: 'event.create', operationId: uuid.next(), uuid: id(10), eventKind, recordingDate: '2031-03-19', projects, notesRoot: id(11), body: id(12), ...(eventKind === 'meeting' ? { minutesRoot: id(13), minutesBody: id(14) } : {}) });
  const values = async (entity: UUID, attribute: string) => (await graph.pull(['*'], entity)).status === 'found' ? (await graph.scan(['*'])).find(e => e.uuid === entity)?.attributes[attribute] ?? [] : [];
  return { graph, outliner, context, prepare, apply, project, event, values, op: uuid.next };
}

it('PD01 cyclic, missing-parent and invalid-sibling reparent leave graph untouched', async () => {
  const s = setup(); try {
    await s.project(1); await s.project(2, 'initiative', id(1)); await s.project(3);
    const before = await s.graph.scan(['*']); const revision = s.graph.revision;
    await expect(s.prepare({ kind: 'project.move', operationId: s.op(), uuid: id(1), parent: id(2) })).rejects.toThrow(/CYCLE/);
    await expect(s.prepare({ kind: 'project.move', operationId: s.op(), uuid: id(1), parent: id(99) })).rejects.toThrow();
    await expect(s.prepare({ kind: 'project.move', operationId: s.op(), uuid: id(1), parent: id(2), after: id(3) })).rejects.toThrow();
    expect(await s.graph.scan(['*'])).toEqual(before); expect(s.graph.revision).toBe(revision);
  } finally { await s.graph.close(); }
});

it('PD02 one event owns canonical fields and unique typed multi-project references', async () => {
  const s = setup(); try {
    await s.project(1); await s.project(2, 'initiative'); await s.event('meeting', [id(1), id(2), id(1)]);
    expect(await s.values(id(10), attr(12))).toEqual([{ type: 'entity', uuid: id(1) }, { type: 'entity', uuid: id(2) }]);
    const snap = await s.outliner.snapshot(); expect(snap.children(id(10)).map(n => n.uuid)).toEqual([id(11), id(13)]);
    expect(snap.blocks().map(n => n.uuid).sort()).toEqual([id(11), id(12), id(13), id(14)].sort());
    expect(snap.blocks().every(n => n.page === id(10))).toBe(true);
    await s.project(3, 'group'); const before = await s.graph.scan(['*']);
    for (const target of [id(3), id(99)]) await expect(s.prepare({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), projects: [target] })).rejects.toThrow();
    expect(await s.graph.scan(['*'])).toEqual(before);
  } finally { await s.graph.close(); }
});

it('PD03 exact reserved definitions bootstrap once and incompatible or partial definitions reject', async () => {
  const s = setup(); try {
    const p = await s.prepare({ kind: 'project.create', operationId: s.op(), uuid: id(1), name: 'P', nodeKind: 'project' });
    expect(p.retainedEffects.filter(e => e.kind === 'entity.create')).toHaveLength(15);
    expect(p.retainedEffects).toContainEqual({ kind: 'fact.set', entity: reserved(12), attribute: ':property/type', value: 'node' });
    expect(p.retainedEffects).toContainEqual({ kind: 'fact.set', entity: reserved(12), attribute: ':property/cardinality', value: 'many' });
    await s.project(1); expect((await s.prepare({ kind: 'project.rename', operationId: s.op(), uuid: id(1), name: 'P2' })).retainedEffects).toEqual([]);
  } finally { await s.graph.close(); }
  for (const assertions of [
    [{ kind: 'entity.create', uuid: reserved(12) }, { kind: 'fact.set', entity: reserved(12), attribute: ':property/name', value: 'Other' }],
    [{ kind: 'entity.create', uuid: reserved(4) }, { kind: 'fact.set', entity: reserved(4), attribute: ':outliner/kind', value: 'page' }],
  ]) {
    const bad = setup(); try {
      await bad.graph.transact({ operationId: bad.op(), source: 'system', assertions }); const before = await bad.graph.scan(['*']);
      await expect(bad.prepare({ kind: 'project.create', operationId: bad.op(), uuid: id(1), name: 'P', nodeKind: 'project' })).rejects.toThrow(/SCHEMA/);
      expect(await bad.graph.scan(['*'])).toEqual(before);
    } finally { await bad.graph.close(); }
  }
});

it('PD03 compatible definitions retain unrelated metadata and missing class links append safely', async () => {
  const s = setup(); try {
    await s.project(1);
    const link = { type: 'entity', uuid: reserved(7) };
    await s.graph.transact({ operationId: s.op(), source: 'system', assertions: [
      { kind: 'fact.retract', entity: reserved(3), attribute: ':class/property', value: link },
      { kind: 'fact.set', entity: reserved(3), attribute: ':user/annotation', value: 'Retain me' },
    ] });
    const p = await s.apply({ kind: 'project.rename', operationId: s.op(), uuid: id(1), name: 'Renamed' });
    expect(p.retainedEffects).toEqual([{ kind: 'fact.set', entity: reserved(3), attribute: ':class/property', value: link }]);
    expect(await s.values(reserved(3), ':user/annotation')).toEqual(['Retain me']);
    for (const assertion of [
      { kind: 'fact.set', entity: reserved(3), attribute: ':class/property', value: { type: 'entity', uuid: reserved(9) } },
      { kind: 'fact.set', entity: reserved(12), attribute: ':property/type', value: 'text' },
      { kind: 'fact.set', entity: reserved(12), attribute: ':property/cardinality', value: 'one' },
    ]) {
      await s.graph.transact({ operationId: s.op(), source: 'system', assertions: [assertion] });
      await expect(s.prepare({ kind: 'project.rename', operationId: s.op(), uuid: id(1), name: 'Again' })).rejects.toThrow(/SCHEMA/);
      await s.graph.transact({ operationId: s.op(), source: 'system', assertions: [{ ...assertion, kind: 'fact.retract' }] });
    }
  } finally { await s.graph.close(); }
});

it('PD04 names, positions, reparent and initiative promotion preserve content and UUIDs', async () => {
  const s = setup(); try {
    await s.project(1, 'group'); await s.project(2, 'initiative', id(1)); await s.project(3, 'project', id(2));
    const b = await s.outliner.insertBlock({ content: 'Description', position: { kind: 'last-child', parent: id(2) } });
    await s.outliner.createPage('Taken');
    await expect(s.prepare({ kind: 'project.rename', operationId: s.op(), uuid: id(2), name: 'taken' })).rejects.toThrow(/TITLE/);
    await s.apply({ kind: 'project.promote', operationId: s.op(), uuid: id(2) });
    expect(await s.values(id(2), ':entity/class')).toEqual([{ type: 'entity', uuid: reserved(3) }]);
    await s.apply({ kind: 'project.move', operationId: s.op(), uuid: id(2) });
    expect(await s.values(id(2), attr(7))).toEqual([]); expect(await s.values(id(3), attr(7))).toEqual([{ type: 'entity', uuid: id(2) }]);
    expect((await s.outliner.snapshot()).block(b.uuid).page).toBe(id(2));
    await expect(s.prepare({ kind: 'project.create', operationId: s.op(), uuid: id(4), name: 'X', nodeKind: 'project', order: 'raw' })).rejects.toThrow();
  } finally { await s.graph.close(); }
});

it('PD05 exact unlink preserves content, other links, and repeated set is no-op', async () => {
  const s = setup(); try {
    await s.project(1); await s.project(2); await s.event('note', [id(1), id(2)]);
    await s.outliner.updateBlock(id(12), 'Keep text'); const snap = await s.outliner.snapshot();
    const p = await s.apply({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), projects: [id(2)] });
    expect(p.steps).toEqual([]); expect(await s.values(id(10), attr(12))).toEqual([{ type: 'entity', uuid: id(2) }]);
    const revision = s.graph.revision;
    expect((await s.apply({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), projects: [id(2), id(2)] })).effects).toEqual([]);
    expect(s.graph.revision).toBe(revision);
    await s.apply({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), projects: [] });
    expect(await s.values(id(10), attr(12))).toEqual([]); expect((await s.outliner.snapshot()).blocks()).toEqual(snap.blocks());
  } finally { await s.graph.close(); }
});

it('PD06 real dates and literal time validate without structural or timezone changes', async () => {
  const s = setup(); try {
    await s.event(); const before = await s.graph.scan(['*']);
    for (const recordingDate of ['2031-02-29', '2032-04-31', '2031-3-19', '0000-01-01', '']) await expect(s.prepare({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), recordingDate })).rejects.toThrow();
    for (const localTime of ['24:00', '10:60', '9:30']) await expect(s.prepare({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), localTime })).rejects.toThrow();
    expect(await s.graph.scan(['*'])).toEqual(before);
    const p = await s.apply({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), recordingDate: '2032-02-29', localTime: '10:30' });
    expect(p.steps).toEqual([]); expect(await s.values(id(10), attr(10))).toEqual(['2032-02-29']); expect(await s.values(id(10), attr(11))).toEqual(['10:30']);
    await s.apply({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), localTime: null }); expect(await s.values(id(10), attr(11))).toEqual([]);
  } finally { await s.graph.close(); }
});

it('PD07 repeated display titles use readable free stored titles and strict seeds', async () => {
  const s = setup(); try {
    await s.outliner.createPage('Planning'); await s.outliner.createPage('planning (2)');
    const raw = { kind: 'event.create', operationId: s.op(), uuid: id(10), eventKind: 'note', recordingDate: '2031-03-19', displayTitle: 'Planning', notesRoot: id(11), body: id(12) };
    await s.apply(raw); expect((await s.outliner.snapshot()).node(id(10))?.content).toBe('Planning (3)');
    expect(await s.values(id(10), attr(9))).toEqual(['Planning']);
    const revision = s.graph.revision; await s.apply({ kind: 'event.rename', operationId: s.op(), uuid: id(10), displayTitle: 'Planning' }); expect(s.graph.revision).toBe(revision);
    for (const seed of [id(11), reserved(1)]) await expect(s.prepare({ ...raw, operationId: s.op(), uuid: id(20), notesRoot: seed })).rejects.toThrow();
    await expect(s.prepare({ ...raw, operationId: s.op(), uuid: id(20), notesRoot: id(21), body: id(21) })).rejects.toThrow();
    await expect(s.prepare({ ...raw, operationId: s.op(), uuid: id(20), notesRoot: id(21), body: id(22), minutesRoot: id(23) })).rejects.toThrow();
  } finally { await s.graph.close(); }
});

it('PD08 participants are unique live ordinary-page references, never label copies', async () => {
  const s = setup(); try {
    const person = await s.outliner.createPage('Person'); const day = await s.outliner.createPage('2031-03-19');
    await s.graph.transact({ operationId: s.op(), source: 'system', assertions: [{ kind: 'fact.set', entity: day.uuid, attribute: ':journal/date', value: '2031-03-19' }] });
    await s.event('meeting'); await s.apply({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), participants: [person.uuid, person.uuid] });
    expect(await s.values(id(10), attr(13))).toEqual([{ type: 'entity', uuid: person.uuid }]);
    for (const target of [id(99), day.uuid, id(12)]) await expect(s.prepare({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), participants: [target] })).rejects.toThrow();
  } finally { await s.graph.close(); }
});

it('PD09 note promotion retains notes and rejects unsupported conversions', async () => {
  for (const to of ['meeting', 'task']) {
    const s = setup(); try {
      await s.event(); await s.outliner.updateBlock(id(12), 'Original'); const original = (await s.outliner.snapshot()).block(id(12));
      await s.apply({ kind: 'event.promote', operationId: s.op(), uuid: id(10), to, ...(to === 'meeting' ? { minutesRoot: id(13), minutesBody: id(14) } : {}) });
      expect((await s.outliner.snapshot()).block(id(12))).toEqual(original);
      expect(await s.values(id(10), ':entity/class')).toEqual([{ type: 'entity', uuid: reserved(to === 'meeting' ? 5 : 6) }]);
      if (to === 'task') expect(await s.values(id(10), ':task/status')).toEqual(['Todo']);
      const before = await s.graph.scan(['*']); await expect(s.prepare({ kind: 'event.promote', operationId: s.op(), uuid: id(10), to: 'task' })).rejects.toThrow(); expect(await s.graph.scan(['*'])).toEqual(before);
    } finally { await s.graph.close(); }
  }
});

it('PD10 legacy promotion moves original rich subtree without copying descendants', async () => {
  const s = setup(); try {
    const page = await s.outliner.createPage('2031-03-19'); const root = await s.outliner.insertBlock({ content: 'Legacy', position: { kind: 'last-child', parent: page.uuid } });
    const child = await s.outliner.insertBlock({ content: 'Child', position: { kind: 'last-child', parent: root.uuid } }); const original = (await s.outliner.snapshot()).block(root.uuid);
    const p = await s.apply({ kind: 'event.promote-block', operationId: s.op(), uuid: id(10), root: root.uuid, notesRoot: id(11), recordingDate: '2031-03-19' });
    expect(p.steps.filter(step => step.kind === 'block.move')).toEqual([{ kind: 'block.move', uuid: root.uuid, position: { kind: 'last-child', parent: id(11) } }]);
    const snap = await s.outliner.snapshot(); expect(snap.block(root.uuid).content).toBe(original.content); expect(snap.block(root.uuid).document).toEqual(original.document);
    expect(snap.block(child.uuid).parent).toBe(root.uuid); expect(snap.block(child.uuid).page).toBe(id(10)); expect(snap.blocks()).toHaveLength(3);
  } finally { await s.graph.close(); }
});

it('PD11 task set cycle and completion use existing facets and preserve recording date', async () => {
  const s = setup(); try {
    await s.event('task');
    await s.apply({ kind: 'event.task-set', operationId: s.op(), uuid: id(10), scheduled: '2032-02-28', deadline: '2032-03-02', repeat: 'daily', priority: 'A' });
    await s.apply({ kind: 'event.task-cycle', operationId: s.op(), uuid: id(10), statuses: ['Todo', 'Doing', 'Done'] }); expect(await s.values(id(10), ':task/status')).toEqual(['Doing']);
    for (const statuses of [['Doing'], ['Doing', 'Doing'], ['Todo', 'Done']]) await expect(s.prepare({ kind: 'event.task-cycle', operationId: s.op(), uuid: id(10), statuses })).rejects.toThrow();
    await s.apply({ kind: 'event.task-complete', operationId: s.op(), uuid: id(10) }); expect(await s.values(id(10), ':task/status')).toEqual(['Todo']); expect(await s.values(id(10), ':task/scheduled')).toEqual(['2032-02-29']);
    expect(await s.values(id(10), attr(10))).toEqual(['2031-03-19']);
    await s.apply({ kind: 'event.task-set', operationId: s.op(), uuid: id(10), scheduled: null, deadline: null, priority: null });
    await expect(s.prepare({ kind: 'event.task-complete', operationId: s.op(), uuid: id(10) })).rejects.toThrow('TASK_SCHEDULE_REQUIRED');
    await s.apply({ kind: 'event.task-set', operationId: s.op(), uuid: id(10), repeat: null }); await s.apply({ kind: 'event.task-complete', operationId: s.op(), uuid: id(10) }); expect(await s.values(id(10), ':task/status')).toEqual(['Done']);
    expect(await s.values(id(10), ':task/priority')).toEqual([]);
    for (const raw of [
      { scheduled: '2031-02-29' }, { deadline: '2031-04-31' }, { repeat: 'weekly' }, { status: '' }, { priority: '' },
    ]) await expect(s.prepare({ kind: 'event.task-set', operationId: s.op(), uuid: id(10), ...raw })).rejects.toThrow();
    await s.graph.transact({ operationId: s.op(), source: 'system', assertions: [{ kind: 'fact.retract', entity: id(10), attribute: ':task/status', value: 'Done' }] });
    await expect(s.prepare({ kind: 'event.task-cycle', operationId: s.op(), uuid: id(10), statuses: ['Todo', 'Done'] })).rejects.toThrow('TASK_STATUS_NOT_FOUND');
  } finally { await s.graph.close(); }
});

it('PD12 inline topic and association form one immutable pure revisioned plan', async () => {
  const s = setup(); try {
    await s.event(); const context = await s.context(); const before = await s.graph.scan(['*']);
    const p = plan({ kind: 'event.create-topic', operationId: s.op(), uuid: id(10), projectUuid: id(1), name: 'New Topic', nodeKind: 'initiative' }, context);
    expect(p.steps).toEqual([{ kind: 'page.create', uuid: id(1), content: 'New Topic' }]);
    expect(p.effects).toContainEqual({ kind: 'fact.set', entity: id(10), attribute: attr(12), value: { type: 'entity', uuid: id(1) } });
    expect(Object.isFrozen(p)).toBe(true); expect(Object.isFrozen(p.effects)).toBe(true); expect(Object.isFrozen(p.effects[0])).toBe(true); expect(p.baseRevision).toBe(s.graph.revision); expect(await s.graph.scan(['*'])).toEqual(before);
    expect(() => plan({ kind: 'event.metadata', operationId: s.op(), uuid: id(10) }, context)).toThrow();
    expect(() => plan({ kind: 'project.create', operationId: 'bad', uuid: id(1), name: 'P', nodeKind: 'project' }, context)).toThrow();
    expect(() => plan({ kind: 'project.create', operationId: s.op(), uuid: id(1), name: 'P', nodeKind: 'project' }, { ...context, revision: -1 })).toThrow();
  } finally { await s.graph.close(); }
});

it('PD12 undefined-only edits reject instead of masquerading as an explicit mutation', async () => {
  const s = setup(); try {
    await s.event('task');
    await expect(s.prepare({ kind: 'event.metadata', operationId: s.op(), uuid: id(10), localTime: undefined })).rejects.toThrow();
    await expect(s.prepare({ kind: 'event.task-set', operationId: s.op(), uuid: id(10), scheduled: undefined })).rejects.toThrow();
  } finally { await s.graph.close(); }
});

it('PD03 user typed values on schema entities are unrelated metadata and stay intact', async () => {
  const s = setup(); try {
    await s.project(1);
    await s.graph.transact({ operationId: s.op(), source: 'system', assertions: [
      { kind: 'entity.create', uuid: id(80) },
      { kind: 'fact.set', entity: id(80), attribute: ':property/name', value: 'Comment' },
      { kind: 'fact.set', entity: id(80), attribute: ':property/type', value: 'text' },
      { kind: 'fact.set', entity: id(80), attribute: ':property/cardinality', value: 'one' },
      { kind: 'fact.set', entity: reserved(3), attribute: `:property/value/${id(80)}`, value: 'User annotation' },
    ] });
    const p = await s.apply({ kind: 'project.rename', operationId: s.op(), uuid: id(1), name: 'Still valid' });
    expect(p.retainedEffects).toEqual([]);
    expect(await s.values(reserved(3), `:property/value/${id(80)}`)).toEqual(['User annotation']);
  } finally { await s.graph.close(); }
});

it('PD04 PD07 ordinary Unicode aliases reject project collisions and suffix canonical event titles', async () => {
  for (const [stored, requested] of [['Σ', 'ς'], ['Café', 'Café']] as const) {
    const s = setup(); try {
      const existing = await s.outliner.createPage(stored); const before = s.graph.revision;
      const legacy = await executePageCreate(requested, { pages: async () => (await s.outliner.snapshot()).pages(), createPage: async () => { throw new Error('Should reuse existing alias'); } });
      expect(legacy).toEqual({ focus: existing.uuid, created: false }); expect(s.graph.revision).toBe(before);
      await expect(s.prepare({ kind: 'project.create', operationId: s.op(), uuid: id(1), name: requested, nodeKind: 'project' })).rejects.toThrow(/TITLE/);
      await s.project(1);
      await expect(s.prepare({ kind: 'project.rename', operationId: s.op(), uuid: id(1), name: requested })).rejects.toThrow(/TITLE/);
      await s.event('note');
      await s.apply({ kind: 'event.rename', operationId: s.op(), uuid: id(10), displayTitle: requested });
      expect((await s.outliner.snapshot()).node(id(10))?.content).toBe(`${requested} (2)`);
      expect(await s.values(id(10), attr(9))).toEqual([requested]);
      await s.apply({ kind: 'event.create', operationId: s.op(), uuid: id(20), eventKind: 'meeting', recordingDate: '2031-03-19', displayTitle: stored, notesRoot: id(21), body: id(22), minutesRoot: id(23), minutesBody: id(24) });
      expect((await s.outliner.snapshot()).node(id(20))?.content).toBe(`${stored} (3)`);
      expect(await s.values(id(20), attr(9))).toEqual([stored]);
      expect((await s.outliner.snapshot()).block(id(22)).page).toBe(id(20));
    } finally { await s.graph.close(); }
  }
});

it('PD12 title comparison port is required and must return a boolean', async () => {
  const s = setup(); try {
    await s.outliner.createPage('Existing'); const context = await s.context();
    const raw = { kind: 'project.create', operationId: s.op(), uuid: id(1), name: 'New', nodeKind: 'project' };
    expect(() => plan(raw, { ...context, titles: undefined } as unknown as Context)).toThrow();
    expect(() => plan(raw, { ...context, titles: { equal: () => 'incorrect' } } as unknown as Context)).toThrow();
  } finally { await s.graph.close(); }
});
