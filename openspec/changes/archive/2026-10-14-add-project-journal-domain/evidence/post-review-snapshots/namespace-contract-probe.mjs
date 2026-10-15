import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { planProjectJournal } = await import(pathToFileURL(resolve('packages/domain/src/index.ts')).href);
const { executePageCreate } = await import(pathToFileURL(resolve('packages/graph-worker/src/portable-page-runtime.ts')).href);
const id = n => `26000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const mismatches = [];
for (const [existing, requested] of [['Σ', 'ς'], ['Café', 'Cafe\u0301']]) {
  let writes = 0;
  const resolved = await executePageCreate(requested, {
    pages: async () => [{ uuid: id(2), content: existing }],
    createPage: async () => { writes++; throw new Error('Unexpected existing-runtime write'); },
  });
  assert.deepEqual(resolved, { focus: id(2), created: false });
  assert.equal(writes, 0);
  const context = { revision: 7, entities: [{ uuid: id(2), attributes: {
    ':outliner/kind': ['page'], ':outliner/content': [existing], ':outliner/deleted': [false],
  } }], order: { between: () => 'b' } };
  let rejected = false;
  try {
    planProjectJournal({ kind: 'project.create', operationId: id(99), uuid: id(1), name: requested, nodeKind: 'project' }, context);
  } catch (error) {
    if (error instanceof Error && error.message === 'PAGE_TITLE_COLLISION') rejected = true;
    else throw error;
  }
  if (!rejected) mismatches.push({ existing, requested, operation: 'project.create', expected: 'PAGE_TITLE_COLLISION', actual: 'accepted' });
  const event = planProjectJournal({ kind: 'event.create', operationId: id(99), uuid: id(3), eventKind: 'note', recordingDate: '2031-03-19', displayTitle: requested, notesRoot: id(4), body: id(5) }, context);
  const title = event.steps.find(step => step.kind === 'page.create')?.content;
  if (title !== `${requested} (2)`) mismatches.push({ existing, requested, operation: 'event.create', expected: `${requested} (2)`, actual: title });
}
console.log(JSON.stringify({ existingRuntimeOracle: 'executePageCreate actual implementation, no writes', mismatches }, null, 2));
assert.equal(mismatches.length, 0, 'Project/event plans must retain the existing ordinary-page title namespace');
