import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { z } from 'zod';
import * as domain from '../../packages/domain/src/index.js';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { createOutliner } from '../../packages/outliner/src/index.js';
import type { OutlinerCompositionInput } from '../../packages/outliner/src/index.js';
import { inspectPinnedUpstream } from '../../packages/compatibility-oracle/src/index.js';
import { baseline } from '../support/harness.js';

const node = z.strictObject({ uuid: z.uuid(), title: z.string() });
const fixtureSchema = z.strictObject({ event: node, a: node, b: node, body: node, notesRoot: z.uuid() });
const snapshotSchema = z.strictObject({ nodes: z.array(z.strictObject({ uuid: z.uuid(), content: z.string(), page: z.uuid().optional() })), projects: z.array(z.uuid()) });
const resultSchema = z.strictObject({ before: snapshotSchema, linked: snapshotSchema, repeated: snapshotSchema, unlinked: snapshotSchema, cleared: snapshotSchema });
const dir = resolve('tests/fixtures/parity/project-journal-identity');
const fixture = fixtureSchema.parse(JSON.parse(readFileSync(resolve(dir, 'fixture.json'), 'utf8')) as unknown);
function native() {
  inspectPinnedUpstream(baseline, resolve('.reference/logseq'));
  const output = execFileSync(process.execPath, ['scripts/run-pinned-upstream.mjs', '--', 'pnpm', '--dir', 'deps/outliner', 'exec', 'nbb-logseq',
    '-cp', ['test', '../db/test', dir].join(delimiter), '-m', 'native-oracle', Buffer.from(JSON.stringify(fixture)).toString('base64')],
    { encoding: 'utf8', windowsHide: true, env: { ...process.env, PATH: resolve('.reference/tools/babashka') + delimiter + (process.env.PATH ?? '') } });
  return resultSchema.parse(JSON.parse(output.trim().split(/\r?\n/).at(-1) ?? 'null') as unknown);
}

it('PD02 PD05 pinned native typed-reference uniqueness and unlink baseline executes', () => {
  const result = native();
  expect(result.before.projects).toEqual([]); expect(result.linked.projects).toEqual([fixture.a.uuid, fixture.b.uuid].sort());
  expect(result.repeated).toEqual(result.linked); expect(result.unlinked.projects).toEqual([fixture.b.uuid]); expect(result.cleared.projects).toEqual([]);
  for (const snapshot of Object.values(result)) expect(snapshot.nodes).toEqual(result.before.nodes);
}, 30000);

it('PD02 PD05 committed pure plans match mapped pinned user UUID text and reference sets', async () => {
  const reference = native();
  const api = domain as unknown as { planProjectJournal?: (raw: unknown, context: unknown) => OutlinerCompositionInput & { baseRevision: number } };
  if (!api.planProjectJournal) throw new Error('DOMAIN_CAPABILITY_UNAVAILABLE: setup RED, not native parity');
  let n = 900; const uuid = { next: () => `25000000-0000-4000-8000-${(n++).toString().padStart(12, '0')}` };
  const graph = createGraphDatabase({ path: ':memory:', uuid, clock: { now: () => 1 } }); const outliner = createOutliner({ graph, uuid });
  const apply = async (raw: unknown) => {
    const p = api.planProjectJournal!(raw, { revision: graph.revision, entities: await graph.scan(['*']), order: { between: () => String(n).padStart(8, '0') }, titles: { equal: (left: string, right: string) => left.localeCompare(right, undefined, { sensitivity: 'accent' }) === 0 } });
    const { baseRevision, ...composition } = p; expect(baseRevision).toBe(graph.revision); await (await outliner.prepareComposition(composition)).commit();
  };
  const snapshot = async () => {
    const state = await outliner.snapshot(); const facts = await graph.scan(['*']);
    return { nodes: [fixture.event, fixture.a, fixture.b, fixture.body].map(f => {
      const item = state.node(domain.asUUID(f.uuid)); if (!item) throw new Error('Missing mapped UUID');
      return { uuid: item.uuid, content: item.content, ...(item.kind === 'block' ? { page: item.page } : {}) };
    }), projects: (facts.find(e => e.uuid === fixture.event.uuid)?.attributes[':property/value/22000000-0000-4000-8000-000000000012'] ?? []).map(value => {
      if (typeof value !== 'object' || value.type !== 'entity') throw new Error('Untyped project reference'); return value.uuid;
    }).sort() };
  };
  try {
    await apply({ kind: 'project.create', operationId: uuid.next(), uuid: fixture.a.uuid, name: fixture.a.title, nodeKind: 'project' });
    await apply({ kind: 'project.create', operationId: uuid.next(), uuid: fixture.b.uuid, name: fixture.b.title, nodeKind: 'initiative' });
    await apply({ kind: 'event.create', operationId: uuid.next(), uuid: fixture.event.uuid, eventKind: 'note', recordingDate: '2031-03-19', displayTitle: fixture.event.title, notesRoot: fixture.notesRoot, body: fixture.body.uuid });
    await outliner.updateBlock(domain.asUUID(fixture.body.uuid), fixture.body.title); const before = await snapshot();
    await apply({ kind: 'event.metadata', operationId: uuid.next(), uuid: fixture.event.uuid, projects: [fixture.a.uuid, fixture.b.uuid, fixture.a.uuid] }); const linked = await snapshot();
    const revision = graph.revision;
    await apply({ kind: 'event.metadata', operationId: uuid.next(), uuid: fixture.event.uuid, projects: [fixture.b.uuid, fixture.a.uuid] }); const repeated = await snapshot(); expect(graph.revision).toBe(revision);
    await apply({ kind: 'event.metadata', operationId: uuid.next(), uuid: fixture.event.uuid, projects: [fixture.b.uuid] }); const unlinked = await snapshot();
    await apply({ kind: 'event.metadata', operationId: uuid.next(), uuid: fixture.event.uuid, projects: [] });
    expect({ before, linked, repeated, unlinked, cleared: await snapshot() }).toEqual(reference);
    expect((await outliner.snapshot()).blocks().filter(block => block.uuid === fixture.body.uuid)).toHaveLength(1);
  } finally { await graph.close(); }
}, 30000);
