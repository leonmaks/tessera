import assert from 'node:assert/strict';
import { createGraphDatabase } from '../../../../packages/graph-db/src/index.js';
import { createOutliner } from '../../../../packages/outliner/src/index.js';
import { planProjectJournal } from '../../../../packages/domain/src/index.js';
import { executePageCreate } from '../../../../packages/graph-worker/src/portable-page-runtime.js';
let n = 1; const uuid = { next: () => `27000000-0000-4000-8000-${(n++).toString().padStart(12, '0')}` };
const graph = createGraphDatabase({ path: ':memory:', uuid, clock: { now: () => 1 } });
const outliner = createOutliner({ graph, uuid });
try {
  for (const [stored, requested] of [['Σ', 'ς'], ['Café', 'Café']]) {
    const existing = await outliner.createPage(stored!); const revision = graph.revision;
    const legacy = await executePageCreate(requested!, { pages: async () => (await outliner.snapshot()).pages(), createPage: async () => { throw new Error('Legacy should reuse'); } });
    assert.equal(legacy.created, false); assert.equal(legacy.focus, existing.uuid); assert.equal(graph.revision, revision);
    const candidate = planProjectJournal({ kind: 'project.create', operationId: uuid.next(), uuid: uuid.next(), name: requested!, nodeKind: 'project' }, { revision, entities: await graph.scan(['*']), order: { between: () => '000100' } });
    assert.equal(candidate.steps[0]?.kind, 'page.create'); assert.equal(graph.revision, revision);
    console.log(JSON.stringify({ stored, requested, legacy, planned: candidate.steps, observation: 'Current planner permits a duplicate within existing ordinary page lookup namespace; no candidate commit performed' }));
  }
} finally { await graph.close(); }
