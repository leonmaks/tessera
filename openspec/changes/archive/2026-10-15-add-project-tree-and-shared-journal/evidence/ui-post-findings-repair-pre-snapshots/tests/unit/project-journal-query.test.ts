import { expect, it } from 'vitest';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { id, pathFor, identity, run, capture, legacy, doc, project, event, journal, record, rows, injectedOwner, property, bindings } from '../support/project-journal-runtime.js';

it('PR03 two journals and event reference the same owner and rich body; reads never initialize days or mutate facts', async () => {
  const runtime = createEditorRuntime(pathFor());
  try {
    const a = await project(runtime, 'A'); const b = await project(runtime, 'B', 'initiative'); const e = await capture(runtime, 'meeting', [a, b, a]);
    await legacy(runtime, { kind: 'block.content.set', uuid: e.body, document: doc('Единое содержание') });
    const before = await runtime.read(); const outputs = [await journal(runtime), await journal(runtime, { kind: 'project', uuid: a }), await journal(runtime, { kind: 'project', uuid: b })];
    for (const output of outputs) {
      expect(rows(output.rows).map(r => r.eventUuid)).toEqual([e.uuid]);
      expect(output.revision).toBe(before.revision); expect(record(output.snapshot).revision).toBe(output.revision);
      expect(JSON.stringify(output.rows)).not.toContain('Единое содержание');
      expect(record(output.snapshot).blocks).toEqual(before.blocks);
    }
    const projection = record((await event(runtime, e.uuid)).event);
    expect(projection).toMatchObject({ uuid: e.uuid, eventKind: 'meeting', projects: [a, b].sort(), fieldStatus: 'valid' });
    expect(rows(projection.fields)).toEqual([
      { role: 'notes', rootUuid: e.notesRoot, children: [e.body] },
      { role: 'minutes', rootUuid: e.minutesRoot, children: [e.minutesBody] }
    ]);
    expect(await runtime.read()).toEqual(before); expect(before.pages.filter(p => p.journalDate)).toEqual([]);
  } finally { await runtime.close(); }
});

it('PR08 tasks coalesce roles on real dates and sort timed entries before timeless UUIDs', async () => {
  const runtime = createEditorRuntime(pathFor());
  try {
    const t = await capture(runtime, 'task'); await run(runtime, { kind: 'event.task-set', uuid: t.uuid, scheduled: '2031-03-19', deadline: '2031-03-19' });
    const later = await capture(runtime, 'note', [], { localTime: '10:30' }); const earlier = await capture(runtime, 'meeting', [], { localTime: '09:00' });
    const result = rows((await journal(runtime)).rows); expect(result.map(x => x.eventUuid)).toEqual([earlier.uuid, later.uuid, t.uuid]);
    expect(result.find(x => x.eventUuid === t.uuid)).toMatchObject({ date: '2031-03-19', roles: ['Recorded', 'Start', 'Due'], task: { status: 'Todo', scheduled: '2031-03-19', deadline: '2031-03-19' } });
    await run(runtime, { kind: 'event.task-set', uuid: t.uuid, scheduled: '2031-03-20', deadline: '2031-03-21' });
    const separate = rows((await journal(runtime, { kind: 'all' }, { to: '2031-03-21' })).rows).filter(x => x.eventUuid === t.uuid);
    expect(separate.map(x => [x.date, x.roles])).toEqual([['2031-03-21', ['Due']], ['2031-03-20', ['Start']], ['2031-03-19', ['Recorded']]]);
  } finally { await runtime.close(); }
});

it('PR08 direct default group scope empty and explicit descendant rollup deduplicates shared events', async () => {
  const runtime = createEditorRuntime(pathFor());
  try {
    const group = await project(runtime, 'Группа', 'group'); const a = await project(runtime, 'A', 'project', group); const b = await project(runtime, 'B', 'initiative', a);
    const e = await capture(runtime, 'note', [a, b]); const orphan = await capture(runtime); const before = await runtime.read();
    expect(rows((await journal(runtime, { kind: 'project', uuid: group })).rows)).toEqual([]);
    expect(rows((await journal(runtime, { kind: 'project', uuid: group, includeDescendants: true })).rows).map(x => x.eventUuid)).toEqual([e.uuid]);
    expect(rows((await journal(runtime, { kind: 'project', uuid: a, includeDescendants: true })).rows).map(x => x.eventUuid)).toEqual([e.uuid]);
    expect(rows((await journal(runtime, { kind: 'all' }, { withoutProject: true })).rows).map(x => x.eventUuid)).toEqual([orphan.uuid]);
    const tree = record(await runtime.query('workspace.projects.tree', { graphId: (await identity(runtime)).graphId }));
    expect(rows(tree.nodes).find(x => x.uuid === b)).toMatchObject({ parent: a, nodeKind: 'initiative', name: 'B' });
    expect(await runtime.read()).toEqual(before);
  } finally { await runtime.close(); }
});

it('PR08 legacy day roots keep physical ownership and promotion moves UUIDs without event copies', async () => {
  const runtime = createEditorRuntime(pathFor());
  try {
    const day = (await legacy(runtime, { kind: 'journal.open', date: '2031-03-19' })).focus!;
    const root = (await legacy(runtime, { kind: 'block.insert', parent: day, content: 'Старые записи' })).focus!;
    const e = await capture(runtime); const p = await project(runtime, 'Проект'); const before = await runtime.read();
    const general = await journal(runtime); expect(rows(general.days)).toEqual([{ date: '2031-03-19', legacyDayUuid: day, legacyRoots: [root] }]);
    expect(rows(general.rows).map(x => x.eventUuid)).toEqual([e.uuid]);
    const scoped = await journal(runtime, { kind: 'project', uuid: p }); expect(rows(scoped.days).some(x => x.legacyDayUuid)).toBe(false);
    expect(await runtime.read()).toEqual(before); expect(before.blocks.find(x => x.uuid === root)?.page).toBe(day);
    const promoted = id(); await run(runtime, { kind: 'event.promote-block', uuid: promoted, root, notesRoot: id(), recordingDate: '2031-03-19', projects: [p] });
    expect(rows((await journal(runtime)).days).every(x => !Array.isArray(x.legacyRoots) || !x.legacyRoots.includes(root))).toBe(true);
    expect((await runtime.read()).blocks.find(x => x.uuid === root)?.page).toBe(promoted);
  } finally { await runtime.close(); }
});

it('PR08 strict invalid foreign missing scope and bounded reads reject without partial publication or mutations', async () => {
  const runtime = createEditorRuntime(pathFor());
  try {
    await capture(runtime); await capture(runtime); const info = await identity(runtime); const before = await runtime.read();
    for (const input of [
      { graphId: id(), scope: { kind: 'all' }, from: '2031-03-19', to: '2031-03-19' },
      { graphId: info.graphId, scope: { kind: 'project', uuid: id() }, from: '2031-03-19', to: '2031-03-19' },
      { graphId: info.graphId, scope: { kind: 'all' }, from: '2031-02-29', to: '2031-03-19' },
      { graphId: info.graphId, scope: { kind: 'all' }, from: '2031-03-20', to: '2031-03-19' },
      { graphId: info.graphId, scope: { kind: 'all' }, from: '2031-03-19', to: '2031-03-19', kinds: ['note', 'note'] },
      { graphId: info.graphId, scope: { kind: 'all' }, from: '2031-03-19', to: '2031-03-19', limit: 1 },
      { graphId: info.graphId, scope: { kind: 'all' }, from: '2031-03-19', to: '2031-03-19', sql: 'SELECT *' }
    ]) { await expect(runtime.query('workspace.journal', input)).rejects.toThrow(); expect(await runtime.read()).toEqual(before); }
    const missing = await event(runtime, id()); expect(missing.status).toBe('absent'); expect(missing.event).toBeUndefined();
  } finally { await runtime.close(); }
});

it('PR03 damaged field layout exposes canonical raw page text instead of losing notes', async () => {
  const graph = createGraphDatabase({ path: ':memory:', uuid: { next: id }, clock: { now: () => 1 } }); const runtime = injectedOwner(graph);
  try {
    const e = await capture(runtime); await legacy(runtime, { kind: 'block.update', uuid: e.body, content: 'Оригинал' });
    // Isolated corrupted-store GIVEN: remove reserved field role, keeping canonical content.
    await graph.transact({ operationId: id(), source: 'editor', assertions: [ { kind: 'fact.retract', entity: e.notesRoot, attribute: property(bindings.fieldRole), value: 'notes' } ] });
    const before = await runtime.read(); const frame = await event(runtime, e.uuid);
    expect(record(frame.event).fieldStatus).toBe('raw-fallback'); expect(record(frame.snapshot).blocks).toEqual(before.blocks);
    expect(before.blocks.find(x => x.uuid === e.body)?.content).toBe('Оригинал'); expect(await runtime.read()).toEqual(before);
  } finally { await runtime.close(); }
});

it.each(['cycle', 'ordinary-parent'] as const)('PR08 stored %s hierarchy rejects tree and rollup without hiding or changing canonical pages', async mode => {
  const graph = createGraphDatabase({ path: ':memory:', uuid: { next: id }, clock: { now: () => 1 } }); const runtime = injectedOwner(graph);
  try {
    const a = await project(runtime, 'A'); const b = await project(runtime, 'B', 'project', a);
    const foreign = mode === 'cycle' ? b : (await legacy(runtime, { kind: 'page.create', title: 'Обычная страница' })).focus!;
    await graph.transact({ operationId: id(), source: 'editor', assertions: [
      { kind: 'fact.set', entity: a, attribute: property(bindings.parent), value: { type: 'entity', uuid: foreign } }
    ] });
    const info = await identity(runtime); const before = await runtime.read(); const facts = await graph.scan(['*']);
    expect(before.pages.some(p => p.uuid === a)).toBe(true); expect(before.pages.some(p => p.uuid === b)).toBe(true);
    await expect(runtime.query('workspace.projects.tree', { graphId: info.graphId })).rejects.toThrow(/CYCLE|PARENT/);
    await expect(journal(runtime, { kind: 'project', uuid: a, includeDescendants: true })).rejects.toThrow(/CYCLE|PARENT/);
    expect(await runtime.read()).toEqual(before); expect(await graph.scan(['*'])).toEqual(facts);
  } finally { await runtime.close(); }
});
