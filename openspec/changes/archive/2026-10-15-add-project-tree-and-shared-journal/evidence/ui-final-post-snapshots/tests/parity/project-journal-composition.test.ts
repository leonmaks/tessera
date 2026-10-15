import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { createOutliner } from '../../packages/outliner/src/index.js';
import { inspectPinnedUpstream } from '../../packages/compatibility-oracle/src/index.js';
import { baseline } from '../support/harness.js';

const nodeSchema = z.strictObject({ uuid: z.uuid(), title: z.string(), edited: z.string().optional() });
const fixtureSchema = z.strictObject({ source: nodeSchema, target: nodeSchema, root: nodeSchema, child: nodeSchema, sibling: nodeSchema });
const projection = z.strictObject({ uuid: z.uuid(), kind: z.enum(['page', 'block']), content: z.string(), children: z.array(z.uuid()), parent: z.uuid().optional(), page: z.uuid().optional() });
const resultSchema = z.strictObject({ before: z.array(projection), moved: z.array(projection), edited: z.array(projection), moveCommits: z.number().int(), editCommits: z.number().int() });

it('CO10 composed subtree movement and multi-entity edit match independently executed pinned native observables', async () => {
  inspectPinnedUpstream(baseline, resolve('.reference/logseq'));
  const dir = resolve('tests/fixtures/parity/project-journal-composition');
  const fixture = fixtureSchema.parse(JSON.parse(readFileSync(resolve(dir, 'fixture.json'), 'utf8')) as unknown);
  const output = execFileSync(process.execPath, ['scripts/run-pinned-upstream.mjs', '--', 'pnpm', '--dir', 'deps/outliner', 'exec', 'nbb-logseq',
    '-cp', ['test', '../db/test', dir].join(delimiter), '-m', 'native-oracle', Buffer.from(JSON.stringify(fixture)).toString('base64')],
    { encoding: 'utf8', windowsHide: true, env: { ...process.env, PATH: resolve('.reference/tools/babashka') + delimiter + (process.env.PATH ?? '') } });
  const reference = resultSchema.parse(JSON.parse(output.trim().split(/\r?\n/).at(-1) ?? 'null') as unknown);
  let counter = 0; const uuid = { next: () => `40000000-0000-4000-8000-${(++counter).toString().padStart(12, '0')}` };
  const graph = createGraphDatabase({ path: ':memory:', uuid, clock: { now: () => 1 } });
  const outliner = createOutliner({ graph, uuid });
  const service = outliner as unknown as { prepareComposition: (input: unknown) => Promise<{ commit(): Promise<void> }> };
  const snapshot = async () => {
    const state = await outliner.snapshot();
    return Object.values(fixture).map(f => {
      const node = state.node(f.uuid as never); if (!node) throw new Error(`Missing fixture node ${f.uuid}`);
      return { uuid: node.uuid, kind: node.kind, content: node.content, children: state.children(node.uuid).map(child => child.uuid),
        ...(node.kind === 'block' ? { parent: node.parent, page: node.page } : {}) };
    });
  };
  try {
    await (await service.prepareComposition({ operationId: uuid.next(), steps: [
      { kind: 'page.create', uuid: fixture.source.uuid, content: fixture.source.title },
      { kind: 'page.create', uuid: fixture.target.uuid, content: fixture.target.title },
      { kind: 'block.insert', uuid: fixture.root.uuid, input: { content: fixture.root.title, position: { kind: 'last-child', parent: fixture.source.uuid } } },
      { kind: 'block.insert', uuid: fixture.child.uuid, input: { content: fixture.child.title, position: { kind: 'last-child', parent: fixture.root.uuid } } },
      { kind: 'block.insert', uuid: fixture.sibling.uuid, input: { content: fixture.sibling.title, position: { kind: 'last-child', parent: fixture.source.uuid } } },
    ], effects: [] })).commit();
    const before = await snapshot(); let count = 0; graph.subscribePostCommit(() => { count++; });
    await (await service.prepareComposition({ operationId: uuid.next(), steps: [{ kind: 'block.move', uuid: fixture.root.uuid, position: { kind: 'last-child', parent: fixture.target.uuid } }], effects: [] })).commit();
    const moved = await snapshot(); const moveCommits = count; count = 0;
    await (await service.prepareComposition({ operationId: uuid.next(), steps: [
      { kind: 'block.update', uuid: fixture.root.uuid, content: fixture.root.edited },
      { kind: 'block.update', uuid: fixture.child.uuid, content: fixture.child.edited },
    ], effects: [] })).commit();
    expect({ before, moved, edited: await snapshot(), moveCommits, editCommits: count }).toEqual(reference);
    expect(reference.moveCommits).toBe(1); expect(reference.editCommits).toBe(1);
  } finally { await graph.close(); }
}, 30000);
