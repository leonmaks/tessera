import { expect, it } from 'vitest';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { id, pathFor, seedIdentity, seedFeature, captureCommand, injectedOwner, identity, run, capture, legacy, doc, project, event, record, bindings, property } from '../support/project-journal-runtime.js';

// Original deferred PJ18 page/root/body and one-revision assertions are preserved.
// Only the admitted fixture/readiness and workspace envelope/schema are updated.
it('PR01 PJ18 creates one event and its owned blocks in a single acknowledged revision', async () => {
  const path = pathFor(); const graphId = await seedIdentity(path); const runtime = createEditorRuntime(path);
  try {
    const before = await runtime.read(); const event = id(); const notes = id(); const body = id();
    const reply = await runtime.execute({ kind: 'workspace.command', protocolVersion: 1, graphId,
      operationId: id(), expectedRevision: before.revision,
      command: { kind: 'event.create', uuid: event, eventKind: 'note', recordingDate: '2031-03-19', notesRoot: notes, body, projects: [] } });
    expect(reply.snapshot.revision).toBe(before.revision + 1);
    expect(reply.snapshot.pages).toEqual(expect.arrayContaining([expect.objectContaining({ uuid: event })]));
    expect(reply.snapshot.blocks).toEqual(expect.arrayContaining([
      expect.objectContaining({ uuid: notes, page: event, parent: event }),
      expect.objectContaining({ uuid: body, page: event, parent: notes }) ]));
  } finally { await runtime.close(); }
});

it('PR06 PJ48 generic edits cannot delete rename split merge or reparent protected field roots', async () => {
  const path = pathFor(); const fixture = await seedFeature(path); const runtime = createEditorRuntime(path);
  try {
    const before = await runtime.read();
    for (const command of [
      { kind: 'block.delete', uuids: [fixture.notesRoot] },
      { kind: 'block.update', uuid: fixture.notesRoot, content: 'Потерянная подпись' },
      { kind: 'block.content.settle', uuid: fixture.notesRoot, document: doc('') },
      { kind: 'block.split', uuid: fixture.notesRoot, offset: 2 },
      { kind: 'block.merge', uuid: fixture.minutesRoot },
      { kind: 'block.move', uuids: [fixture.minutesRoot], target: fixture.notesRoot, placement: 'inside' }
    ]) {
      await expect(legacy(runtime, command)).rejects.toThrow();
      expect(await runtime.read()).toEqual(before);
    }
    const settled = await legacy(runtime, { kind: 'block.content.settle', uuid: fixture.minutesBody, document: doc('') });
    expect(settled.snapshot.blocks.some(b => b.uuid === fixture.minutesBody)).toBe(false);
    expect(settled.snapshot.pages.some(p => p.uuid === fixture.uuid)).toBe(true);
    expect(settled.snapshot.blocks.find(b => b.uuid === fixture.minutesRoot)?.content).toBe('Протокол');
    await legacy(runtime, { kind: 'history.undo' });
    expect((await runtime.read()).blocks.find(b => b.uuid === fixture.minutesBody)?.parent).toBe(fixture.minutesRoot);
  } finally { await runtime.close(); }
});

it('PR11 PJ18 precommit injected failure leaves schema content receipt revision and both stacks unchanged and retryable', async () => {
  const graph = createGraphDatabase({ path: pathFor(), uuid: { next: id }, clock: { now: () => 1 } }); let reject = false;
  const port = new Proxy(graph, { get(target, key) {
    if (key === 'transact') return (input: unknown) => reject ? Promise.reject(new Error('INJECTED_PRECOMMIT_FAILURE')) : target.transact(input);
    const value: unknown = Reflect.get(target, key); return typeof value === 'function' ? value.bind(target) : value;
  } });
  const runtime = injectedOwner(port);
  try {
    const before = await identity(runtime); const facts = await graph.scan(['*']); const command = captureCommand(); const operationId = id();
    reject = true; await expect(run(runtime, command, operationId)).rejects.toThrow('INJECTED_PRECOMMIT_FAILURE');
    expect(await graph.scan(['*'])).toEqual(facts); expect(await runtime.read()).toEqual(before.snapshot);
    reject = false; const result = await run(runtime, command, operationId);
    expect(result.revision).toBe(before.revision + 1); expect((await runtime.read()).canUndo).toBe(true);
    const committed = await graph.scan(['*']); graph.subscribePostCommit(() => { throw new Error('INJECTED_LISTENER_FAILURE'); });
    await run(runtime, { kind: 'event.metadata', uuid: command.uuid, localTime: '10:30' });
    expect(graph.listenerFailures.at(-1)?.message).toBe('INJECTED_LISTENER_FAILURE');
    expect(await graph.scan(['*'])).not.toEqual(committed);
  } finally { await runtime.close(); }
});

it('PR06 PJ42 global inverse validation refuses a parent cycle without consuming history or overwriting foreign facts', async () => {
  const graph = createGraphDatabase({ path: ':memory:', uuid: { next: id }, clock: { now: () => 1 } }); const runtime = injectedOwner(graph);
  try {
    const b = await project(runtime, 'B'); const a = await project(runtime, 'A', 'project', b);
    await run(runtime, { kind: 'project.move', uuid: a });
    // Isolated foreign-history GIVEN: one validated parent fact, no second worker/connection.
    // Current A is root and B can legally become its child. The pending inverse A->B would cycle.
    await graph.transact({ operationId: id(), source: 'editor', assertions: [
      { kind: 'fact.set', entity: b, attribute: property(bindings.parent), value: { type: 'entity', uuid: a } } ] });
    const before = await runtime.read(); const facts = await graph.scan(['*']);
    await expect(legacy(runtime, { kind: 'history.undo' })).rejects.toThrow(/CYCLE|HISTORY/);
    expect(await runtime.read()).toEqual(before); expect(await graph.scan(['*'])).toEqual(facts);
    await graph.transact({ operationId: id(), source: 'editor', assertions: [
      { kind: 'fact.retract', entity: b, attribute: property(bindings.parent), value: { type: 'entity', uuid: a } } ] });
    await legacy(runtime, { kind: 'history.undo' });
    expect((await graph.scan(['*'])).find(e => e.uuid === a)?.attributes[property(bindings.parent)]).toEqual([{ type: 'entity', uuid: b }]);
  } finally { await runtime.close(); }
});

it('PR06 shared ordered history reverses content before membership and preserves unrelated metadata', async () => {
  const graph = createGraphDatabase({ path: ':memory:', uuid: { next: id }, clock: { now: () => 1 } }); const runtime = injectedOwner(graph);
  try {
    const a = await project(runtime, 'A'); const b = await project(runtime, 'B'); const e = await capture(runtime, 'note', [a]);
    await run(runtime, { kind: 'event.project.add', uuid: e.uuid, projectUuid: b });
    await legacy(runtime, { kind: 'block.content.set', uuid: e.body, document: doc('Последняя мысль') });
    await graph.transact({ operationId: id(), source: 'editor', assertions: [ { kind: 'fact.set', entity: e.uuid, attribute: ':user/unrelated', value: 'keep' } ] });
    await legacy(runtime, { kind: 'history.undo' });
    expect((await runtime.read()).blocks.find(x => x.uuid === e.body)?.content).toBe('');
    expect(record((await event(runtime, e.uuid)).event).projects).toEqual([a, b].sort());
    await legacy(runtime, { kind: 'history.undo' }); expect(record((await event(runtime, e.uuid)).event).projects).toEqual([a]);
    expect((await graph.scan(['*'])).find(x => x.uuid === e.uuid)?.attributes[':user/unrelated']).toEqual(['keep']);
    await legacy(runtime, { kind: 'history.redo' }); expect(record((await event(runtime, e.uuid)).event).projects).toEqual([a, b].sort());
  } finally { await runtime.close(); }
});
