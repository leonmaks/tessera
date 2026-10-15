import { expect, it } from 'vitest';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { createOutliner } from '../../packages/outliner/src/index.js';
import type { OutlinerGraph } from '../../packages/outliner/src/index.js';
import { asUUID } from '../../packages/domain/src/index.js';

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
