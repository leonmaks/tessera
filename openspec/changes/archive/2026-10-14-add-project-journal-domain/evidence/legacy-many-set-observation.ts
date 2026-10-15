import assert from 'node:assert/strict';
import { createPropertyTaskJournalWorker } from '../../../../packages/graph-worker/src/index.js';
const id = (n: number) => `26000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;
const worker = createPropertyTaskJournalWorker(':memory:');
try {
  for (const [n, date] of [[1, '2031-03-19'], [2, '2031-03-20'], [3, '2031-03-21']] as const) {
    await worker.execute({ kind: 'journal.get', operationId: id(n + 20), journal: id(n), date, display: date });
  }
  await worker.execute({ kind: 'property.define', operationId: id(24), uuid: id(4), name: 'Typed relationships baseline', type: 'node', cardinality: 'many' });
  await worker.execute({ kind: 'property.set', operationId: id(25), entity: id(1), property: id(4), values: [{ type: 'node', value: id(2) }, { type: 'node', value: id(3) }] });
  await worker.execute({ kind: 'property.set', operationId: id(26), entity: id(1), property: id(4), values: [{ type: 'node', value: id(3) }] });
  const entity = await worker.pull(id(1)); assert.equal(entity.status, 'found');
  if (entity.status !== 'found') throw new Error('Missing baseline entity');
  const values = entity.entity.attributes[`:property/value/${id(4)}`];
  assert.deepEqual(values, [{ type: 'entity', uuid: id(2) }, { type: 'entity', uuid: id(3) }]);
  console.log(JSON.stringify({ observation: 'legacy many-set appends instead of exact replacement', actual: values, requested: [id(3)], qualification: 'Existing legacy worker behavior only; new project planner not installed, no new behavior PASS or graph-file mutation claimed' }));
} finally { await worker.close(); }
