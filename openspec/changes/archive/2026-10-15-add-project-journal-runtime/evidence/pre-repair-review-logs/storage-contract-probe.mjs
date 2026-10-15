import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createGraphDatabase } from '../../../../../packages/graph-db/src/index.ts';
import { createOutliner } from '../../../../../packages/outliner/src/index.ts';

const graph = createGraphDatabase({ path: ':memory:', uuid: { next: randomUUID }, clock: { now: () => 1 } });
try {
  const uuid = randomUUID(); const operationId = randomUUID();
  const input = { operationId, source: 'editor', assertions: [
    { kind: 'entity.create', uuid },
    { kind: 'fact.set', entity: uuid, attribute: ':outliner/kind', value: 'page' },
    { kind: 'fact.set', entity: uuid, attribute: ':outliner/content', value: '  Проверка существующего контракта  ' }
  ] };
  await graph.transact(input);
  const pages = (await createOutliner({ graph, uuid: { next: randomUUID } }).snapshot()).pages();
  assert.deepEqual(pages, [{ uuid, kind: 'page', content: '  Проверка существующего контракта  ' }]);
  await assert.rejects(graph.transact({ ...input, source: 'sync' }), /already used with different input/);
  assert.equal(graph.revision, 1);
  console.log(JSON.stringify({ canonicalPageVisible: true, exactTitlePreserved: true, establishedConflictMessage: true, conflictRevisionUnchanged: true }));
} finally { await graph.close(); }
