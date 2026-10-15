import { expect, it } from 'vitest';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { startEditorHost } from '../../packages/desktop-cli-runtime/src/editor-host.js';
import { id, pathFor, identity, run, capture, captureCommand, legacy, doc, project, event, record, envelope, bindings, injectedOwner } from '../support/project-journal-runtime.js';

it('PR02 lost ACK creation replay after restart keeps UUIDs and revision and rejects changed payload', async () => {
  const path = pathFor(); let runtime = createEditorRuntime(path); const command = captureCommand('meeting'); const operationId = id();
  try {
    // Operation id deliberately equals a user UUID. Receipts must use another entity.
    const request = await envelope(runtime, command, command.uuid);
    const committed = record(await runtime.execute(request)); const before = await runtime.read();
    await legacy(runtime, { kind: 'block.content.set', uuid: command.body, document: doc('Последняя версия') });
    await runtime.close(); runtime = createEditorRuntime(path); const current = await runtime.read();
    const replay = record(await runtime.execute(request));
    expect(replay.outcome).toBe('replayed'); expect(replay.revision).toBe(current.revision); expect(await runtime.read()).toEqual(current);
    expect(current.pages.filter(p => p.uuid === command.uuid)).toHaveLength(1);
    expect(current.blocks.filter(b => b.uuid === command.body)).toHaveLength(1);
    expect(current.blocks.find(b => b.uuid === command.body)?.content).toBe('Последняя версия');
    expect(before.revision).toBe(committed.revision);
    await expect(runtime.execute({ ...request, command: { ...command, displayTitle: 'Конфликт' } })).rejects.toThrow(/CONFLICT/);
    expect(await runtime.read()).toEqual(current);
    await expect(run(runtime, captureCommand(), operationId, 0)).rejects.toThrow(/STALE/);
  } finally { await runtime.close(); }
});

it('PR02 creation receipts survive undo and restart and cannot resurrect reversed content', async () => {
  const path = pathFor(); let runtime = createEditorRuntime(path); const command = captureCommand();
  try {
    const request = await envelope(runtime, command); await runtime.execute(request);
    await legacy(runtime, { kind: 'history.undo' }); const reversed = await runtime.read();
    expect(reversed.pages.some(p => p.uuid === command.uuid)).toBe(false);
    expect(record(await runtime.execute(request)).outcome).toBe('reversed'); expect(await runtime.read()).toEqual(reversed);
    await legacy(runtime, { kind: 'history.redo' }); expect((await runtime.read()).blocks.some(b => b.uuid === command.body)).toBe(true);
    await legacy(runtime, { kind: 'history.undo' }); await runtime.close(); runtime = createEditorRuntime(path);
    const reopened = await runtime.read(); expect(record(await runtime.execute(request)).outcome).toBe('reversed');
    expect(await runtime.read()).toEqual(reopened); expect(reopened.pages.some(p => p.uuid === command.uuid)).toBe(false);
  } finally { await runtime.close(); }
});

it('PR10 inline topic and link are one commit while collision and identical metadata commit nothing', async () => {
  const runtime = createEditorRuntime(pathFor());
  try {
    const e = await capture(runtime); const before = await runtime.read(); const p = id();
    await run(runtime, { kind: 'event.create-topic', uuid: e.uuid, projectUuid: p, name: 'Новая тема', nodeKind: 'initiative' });
    const after = await runtime.read(); expect(after.revision).toBe(before.revision + 1); expect(after.pages.find(x => x.uuid === p)?.content).toBe('Новая тема');
    expect(record((await event(runtime, e.uuid)).event).projects).toEqual([p]);
    await expect(run(runtime, { kind: 'event.create-topic', uuid: e.uuid, projectUuid: id(), name: 'НОВАЯ ТЕМА', nodeKind: 'project' })).rejects.toThrow(/COLLISION/);
    expect(await runtime.read()).toEqual(after);
    await run(runtime, { kind: 'event.metadata', uuid: e.uuid, projects: [p, p] }); expect(await runtime.read()).toEqual(after);
    await legacy(runtime, { kind: 'history.undo' }); expect((await runtime.read()).pages.some(x => x.uuid === p)).toBe(false);
    expect(record((await event(runtime, e.uuid)).event).projects).toEqual([]);
  } finally { await runtime.close(); }
});

it('PR10 task completion receipt after restart cannot advance a daily task twice', async () => {
  const path = pathFor(); let runtime = createEditorRuntime(path);
  try {
    const e = await capture(runtime, 'task');
    await run(runtime, { kind: 'event.task-set', uuid: e.uuid, scheduled: '2032-02-28', deadline: '2032-03-02', repeat: 'daily', priority: 'A' });
    const request = await envelope(runtime, { kind: 'event.task-complete', uuid: e.uuid }); const before = await runtime.read();
    await runtime.execute(request); const after = await runtime.read(); expect(after.revision).toBe(before.revision + 1);
    const data = record((await event(runtime, e.uuid)).event); expect(data.recordingDate).toBe('2031-03-19');
    expect(record(data.task)).toMatchObject({ status: 'Todo', scheduled: '2032-02-29', deadline: '2032-03-02', priority: 'A', repeat: 'daily' });
    await runtime.close(); runtime = createEditorRuntime(path); const reopened = await runtime.read();
    expect(record(await runtime.execute(request)).outcome).toBe('replayed'); expect(await runtime.read()).toEqual(reopened);
    expect(record(record((await event(runtime, e.uuid)).event).task).scheduled).toBe('2032-02-29');
    await run(runtime, { kind: 'event.task-cycle', uuid: e.uuid, statuses: ['Todo', 'Doing', 'Done'] });
    expect(record(record((await event(runtime, e.uuid)).event).task).status).toBe('Doing');
  } finally { await runtime.close(); }
});

it('PR13 stale unlink retries one target preserves foreign links and removal of absent valid target is no-op', async () => {
  const runtime = createEditorRuntime(pathFor());
  try {
    const a = await project(runtime, 'A'); const b = await project(runtime, 'B'); const c = await project(runtime, 'C'); const e = await capture(runtime, 'note', [a, b]);
    const removal = await envelope(runtime, { kind: 'event.project.remove', uuid: e.uuid, projectUuid: a });
    await run(runtime, { kind: 'event.project.add', uuid: e.uuid, projectUuid: c }); const before = await runtime.read();
    await expect(runtime.execute(removal)).rejects.toThrow(/STALE/); expect(await runtime.read()).toEqual(before);
    const retry = { ...removal, expectedRevision: before.revision }; await runtime.execute(retry);
    expect(record((await event(runtime, e.uuid)).event).projects).toEqual([b, c].sort());
    expect((await runtime.read()).blocks.filter(x => x.page === e.uuid).map(x => x.uuid).sort()).toEqual([e.notesRoot, e.body].sort());
    const after = await runtime.read(); await runtime.execute(retry); expect(await runtime.read()).toEqual(after);
    await run(runtime, removal.command); expect(await runtime.read()).toEqual(after);
    await expect(run(runtime, { ...removal.command, projectUuid: id() })).rejects.toThrow(/NOT_FOUND/);
    await expect(run(runtime, { kind: 'event.project.add', uuid: e.uuid, projectUuid: e.uuid })).rejects.toThrow();
    expect(await runtime.read()).toEqual(after);
  } finally { await runtime.close(); }
});

it('PR06 generic rename maintains feature title and rejects a global colliding history inverse', async () => {
  const graph = createGraphDatabase({ path: ':memory:', uuid: { next: id }, clock: { now: () => 1 } }); const runtime = injectedOwner(graph);
  try {
    const e = await capture(runtime); await legacy(runtime, { kind: 'page.rename', uuid: e.uuid, title: 'Согласованное название' });
    expect(record((await event(runtime, e.uuid)).event).displayTitle).toBe('Согласованное название');
    const a = await project(runtime, 'Исходное'); await run(runtime, { kind: 'project.rename', uuid: a, name: 'Новое' });
    const collision = id(); await graph.transact({ operationId: id(), source: 'editor', assertions: [
      { kind: 'entity.create', uuid: collision }, { kind: 'fact.set', entity: collision, attribute: ':outliner/kind', value: 'page' },
      { kind: 'fact.set', entity: collision, attribute: ':outliner/content', value: 'ИСХОДНОЕ' }
    ] });
    const before = await runtime.read(); expect(before.pages).toContainEqual({ uuid: collision, kind: 'page', content: 'ИСХОДНОЕ' });
    await expect(legacy(runtime, { kind: 'history.undo' })).rejects.toThrow(/COLLISION|HISTORY/);
    expect(await runtime.read()).toEqual(before); expect(before.canUndo).toBe(true);
  } finally { await runtime.close(); }
});

it('PR10 note promotion and legacy subtree promotion keep bodies descendants and rich documents', async () => {
  const runtime = createEditorRuntime(pathFor());
  try {
    const e = await capture(runtime); await legacy(runtime, { kind: 'block.content.set', uuid: e.body, document: doc('Смысл остаётся') });
    const before = await runtime.read(); const m = id(); const body = id();
    await run(runtime, { kind: 'event.promote', uuid: e.uuid, to: 'meeting', minutesRoot: m, minutesBody: body });
    expect((await runtime.read()).blocks.find(x => x.uuid === e.body)?.document).toEqual(before.blocks.find(x => x.uuid === e.body)?.document);
    const day = (await legacy(runtime, { kind: 'journal.open', date: '2031-03-18' })).focus!;
    const root = (await legacy(runtime, { kind: 'block.insert', parent: day, content: 'Старый корень' })).focus!;
    const child = (await legacy(runtime, { kind: 'block.insert', parent: root, content: 'Дочерняя мысль' })).focus!;
    const uuid = id(); const notes = id(); const prior = await runtime.read();
    await run(runtime, { kind: 'event.promote-block', uuid, root, notesRoot: notes, recordingDate: '2031-03-18' });
    const after = await runtime.read(); expect(after.revision).toBe(prior.revision + 1);
    expect(after.blocks.find(x => x.uuid === root)).toMatchObject({ parent: notes, page: uuid, content: 'Старый корень' });
    expect(after.blocks.find(x => x.uuid === child)).toMatchObject({ parent: root, page: uuid, content: 'Дочерняя мысль' });
    expect(after.blocks.filter(x => x.content === 'Дочерняя мысль')).toHaveLength(1);
  } finally { await runtime.close(); }
});

it('PR01 invalid seeds scope and schema plans leave facts and history unchanged', async () => {
  const runtime = createEditorRuntime(pathFor());
  try {
    const before = await runtime.read(); const command = captureCommand(); const info = await identity(runtime);
    for (const request of [
      { ...await envelope(runtime, command), graphId: id() },
      await envelope(runtime, { ...command, recordingDate: '2031-02-29' }),
      await envelope(runtime, { ...command, notesRoot: bindings.parent }),
      await envelope(runtime, { ...command, body: command.uuid }),
    ]) { await expect(runtime.execute(request)).rejects.toThrow(); expect(await runtime.read()).toEqual(before); }
    expect((await identity(runtime)).graphId).toBe(info.graphId);
  } finally { await runtime.close(); }
});

it('PR07 Node worker and authenticated HTTP host validate workspace transport and retain one live owner', async () => {
  const path = pathFor(); const first = await startEditorHost({ path }); let second: Awaited<ReturnType<typeof startEditorHost>> | undefined;
  const handle = (host: typeof first) => {
    const method = (host as unknown as { handle?: (raw: unknown) => Promise<unknown> }).handle;
    if (!method) throw new Error('WORKSPACE_HOST_UNAVAILABLE: setup RED'); return method;
  };
  try {
    second = await startEditorHost({ path }); expect(second.owned).toBe(false); expect(second.endpoint).toBe(first.endpoint);
    const info = record(await handle(second)({ kind: 'query', name: 'workspace.identity', input: {} }));
    const request = { kind: 'workspace.command', protocolVersion: 1, graphId: info.graphId, operationId: id(), expectedRevision: info.revision, command: captureCommand() };
    const result = record(await handle(second)(request)); expect(result.revision).toBe(Number(info.revision) + 1);
    expect((await first.request(null)).snapshot.pages.some(p => p.uuid === request.command.uuid)).toBe(true);
    await expect(handle(second)({ ...request, command: { kind: 'datoms.apply', assertions: [] } })).rejects.toThrow();
    expect((await fetch(first.endpoint, { method: 'POST', body: JSON.stringify(request) })).status).toBe(403);
    expect((await first.request(null)).snapshot.revision).toBe(result.revision);
  } finally { await second?.close(); await first.close(); }
});

it('PR02 durable receipts are independent UUID metadata with digest only and retain spent noncreation replay', async () => {
  const path = pathFor(); let runtime = createEditorRuntime(path); const operationId = id();
  try {
    const e = await capture(runtime); const request = await envelope(runtime, { kind: 'event.rename', uuid: e.uuid, displayTitle: 'Не копировать в квитанцию' }, operationId);
    await runtime.execute(request); await legacy(runtime, { kind: 'history.undo' }); const before = await runtime.read();
    await runtime.close(); runtime = createEditorRuntime(path); const ready = await runtime.read();
    expect(record(await runtime.execute(request)).outcome).toBe('replayed'); expect(await runtime.read()).toEqual(ready);
    expect(record((await event(runtime, e.uuid)).event).displayTitle).not.toBe('Не копировать в квитанцию');
    expect(ready.pages).toEqual(before.pages); await runtime.close();
    const graph = createGraphDatabase({ path, uuid: { next: id }, clock: { now: () => 1 } });
    try {
      const receipt = (await graph.scan(['*'])).find(x => x.attributes[':workspace/receipt-operation']?.includes(operationId));
      expect(receipt).toBeDefined(); expect(receipt!.uuid).not.toBe(operationId); expect(receipt!.uuid).not.toBe(e.uuid);
      expect(receipt!.attributes[':workspace/receipt-fingerprint']).toEqual([expect.stringMatching(/^[a-f0-9]{64}$/)]);
      expect(receipt!.attributes[':workspace/receipt-created']).toEqual(['[]']);
      expect(JSON.stringify(receipt)).not.toContain('Не копировать в квитанцию');
    } finally { await graph.close(); }
  } finally { await runtime.close(); }
});

it('PR06 event rename inverse rejects a foreign ordinary-page title collision without consuming history', async () => {
  const graph = createGraphDatabase({ path: ':memory:', uuid: { next: id }, clock: { now: () => 1 } }); const runtime = injectedOwner(graph);
  try {
    const e = await capture(runtime, 'note', [], { displayTitle: 'Прежнее название' });
    await run(runtime, { kind: 'event.rename', uuid: e.uuid, displayTitle: 'Новое название' });
    const foreign = id(); await graph.transact({ operationId: id(), source: 'editor', assertions: [
      { kind: 'entity.create', uuid: foreign }, { kind: 'fact.set', entity: foreign, attribute: ':outliner/kind', value: 'page' },
      { kind: 'fact.set', entity: foreign, attribute: ':outliner/content', value: 'ПРЕЖНЕЕ НАЗВАНИЕ' }
    ] });
    const before = await runtime.read(); const facts = await graph.scan(['*']);
    expect(before.pages).toContainEqual({ uuid: foreign, kind: 'page', content: 'ПРЕЖНЕЕ НАЗВАНИЕ' });
    await expect(legacy(runtime, { kind: 'history.undo' })).rejects.toThrow(/COLLISION|HISTORY/);
    expect(await runtime.read()).toEqual(before); expect(await graph.scan(['*'])).toEqual(facts);
    expect(record((await event(runtime, e.uuid)).event).displayTitle).toBe('Новое название'); expect(before.canUndo).toBe(true);
  } finally { await runtime.close(); }
});
