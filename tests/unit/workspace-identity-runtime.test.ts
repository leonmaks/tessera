import { copyFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { createOutliner } from '../../packages/outliner/src/index.js';
import { id, identity, pathFor, record, seedIdentity } from '../support/project-journal-runtime.js';

it('PR05 PJ53 initializes once before ready without project schema and keeps identity after reopen and copy', async () => {
  const path = pathFor(); let runtime = createEditorRuntime(path); let original: Awaited<ReturnType<typeof identity>>;
  try {
    original = await identity(runtime); expect(original.revision).toBe(1); expect(original.snapshot.pages).toEqual([]);
    const tree = record(await runtime.query('workspace.projects.tree', { graphId: original.graphId }));
    expect(tree.nodes).toEqual([]); expect(record(tree.capabilities).createProject).toBe(true);
    expect((await runtime.read()).revision).toBe(1);
    await runtime.close(); runtime = createEditorRuntime(path);
    expect(await identity(runtime)).toEqual(original);
  } finally { await runtime.close(); }
  const graph = createGraphDatabase({ path, uuid: { next: id }, clock: { now: () => 1 } });
  try {
    const facts = await graph.scan(['*']);
    expect(facts.filter(e => e.attributes[':workspace/identity-version']?.length)).toHaveLength(1);
    expect(facts.some(e => e.attributes[':class/name']?.length || e.attributes[':property/name']?.length)).toBe(false);
  } finally { await graph.close(); }
  const copied = pathFor(); copyFileSync(path, copied); const copy = createEditorRuntime(copied);
  const different = createEditorRuntime(pathFor());
  try { expect((await identity(copy)).graphId).toBe(original!.graphId); expect((await identity(copy)).revision).toBe(1);
    expect((await identity(different)).graphId).not.toBe(original!.graphId);
  } finally { await copy.close(); await different.close(); }
});

it('PR05 PJ54 conflicting identities fail initialization atomically and retain user facts', async () => {
  const path = pathFor(); await seedIdentity(path); await seedIdentity(path);
  const graph = createGraphDatabase({ path, uuid: { next: id }, clock: { now: () => 1 } });
  const page = id(); await graph.transact({ operationId: id(), source: 'editor', assertions: [
    { kind: 'entity.create', uuid: page }, { kind: 'fact.set', entity: page, attribute: ':outliner/kind', value: 'page' },
    { kind: 'fact.set', entity: page, attribute: ':outliner/content', value: 'Незаменимые пользовательские записи' }
  ] });
  expect((await createOutliner({ graph, uuid: { next: id } }).snapshot()).pages()).toContainEqual({ uuid: page, kind: 'page', content: 'Незаменимые пользовательские записи' });
  const before = await graph.scan(['*']); const revision = graph.revision; await graph.close();
  const runtime = createEditorRuntime(path);
  try { await expect(runtime.read()).rejects.toThrow(/IDENTITY/); } finally { await runtime.close(); }
  const reopened = createGraphDatabase({ path, uuid: { next: id }, clock: { now: () => 1 } });
  try { expect(await reopened.scan(['*'])).toEqual(before); expect(reopened.revision).toBe(revision); } finally { await reopened.close(); }
});

it('PR05 rejects a malformed identity instead of repairing it by overwriting', async () => {
  const path = pathFor(); const graph = createGraphDatabase({ path, uuid: { next: id }, clock: { now: () => 1 } }); const uuid = id();
  await graph.transact({ operationId: id(), source: 'editor', assertions: [ { kind: 'entity.create', uuid },
    { kind: 'fact.set', entity: uuid, attribute: ':workspace/identity-version', value: 99 } ] });
  const before = await graph.scan(['*']); await graph.close();
  const runtime = createEditorRuntime(path);
  try { await expect(runtime.read()).rejects.toThrow(/IDENTITY/); } finally { await runtime.close(); }
  const reopened = createGraphDatabase({ path, uuid: { next: id }, clock: { now: () => 1 } });
  try { expect(await reopened.scan(['*'])).toEqual(before); expect(reopened.revision).toBe(1); } finally { await reopened.close(); }
});
