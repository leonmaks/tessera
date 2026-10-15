import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { z } from 'zod';
import * as domain from '../../packages/domain/src/index.js';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { pathFor, run, legacy, record } from '../support/project-journal-runtime.js';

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


it('PR03 real runtime matches mapped pinned native UUID text page and typed project reference sets', async () => {
  const reference = native(); const runtime = createEditorRuntime(pathFor());
  const mapped = async () => {
    const state = await runtime.read();
    const projection = record(await runtime.query('workspace.event', { graphId: record(await runtime.query('workspace.identity', {})).graphId, uuid: fixture.event.uuid }));
    return { nodes: [fixture.event, fixture.a, fixture.b, fixture.body].map(f => {
      const item = [...state.pages, ...state.blocks].find(x => x.uuid === f.uuid); if (!item) throw new Error('Missing mapped UUID');
      return { uuid: item.uuid, content: item.content, ...(item.kind === 'block' ? { page: item.page } : {}) };
    }), projects: record(projection.event).projects };
  };
  try {
    await run(runtime, { kind: 'project.create', uuid: fixture.a.uuid, name: fixture.a.title, nodeKind: 'project' });
    await run(runtime, { kind: 'project.create', uuid: fixture.b.uuid, name: fixture.b.title, nodeKind: 'initiative' });
    await run(runtime, { kind: 'event.create', uuid: fixture.event.uuid, eventKind: 'note', recordingDate: '2031-03-19', displayTitle: fixture.event.title, notesRoot: fixture.notesRoot, body: fixture.body.uuid });
    await legacy(runtime, { kind: 'block.update', uuid: fixture.body.uuid, content: fixture.body.title }); const before = await mapped();
    await run(runtime, { kind: 'event.metadata', uuid: fixture.event.uuid, projects: [fixture.a.uuid, fixture.b.uuid, fixture.a.uuid] }); const linked = await mapped();
    const revision = (await runtime.read()).revision;
    await run(runtime, { kind: 'event.metadata', uuid: fixture.event.uuid, projects: [fixture.b.uuid, fixture.a.uuid] }); const repeated = await mapped(); expect((await runtime.read()).revision).toBe(revision);
    await run(runtime, { kind: 'event.project.remove', uuid: fixture.event.uuid, projectUuid: fixture.a.uuid }); const unlinked = await mapped();
    await run(runtime, { kind: 'event.metadata', uuid: fixture.event.uuid, projects: [] }); const cleared = await mapped();
    expect({ before, linked, repeated, unlinked, cleared }).toEqual(reference);
    expect((await runtime.read()).blocks.filter(b => b.uuid === fixture.body.uuid)).toHaveLength(1);
  } finally { await runtime.close(); }
}, 30000);
