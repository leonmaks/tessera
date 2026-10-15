import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import type { UUID } from '../../packages/domain/src/index.js';

async function run(runtime: ReturnType<typeof createEditorRuntime>, command: unknown) {
  const reply = await runtime.execute({ operationId: randomUUID(), revision: (await runtime.read()).revision, command });
  return reply;
}

it('surfaces bounded worker keyword search results to the UI over the authoritative graph', async () => {
  const path = join(mkdtempSync(join(tmpdir(), 'tessera-search-ui-')), 'graph.sqlite');
  const runtime = createEditorRuntime(path);
  try {
    const page = (await run(runtime, { kind: 'page.create', title: 'Notes' })).focus!;
    const a = (await run(runtime, { kind: 'block.insert', parent: page, content: 'hello world' })).focus!;
    const b = (await run(runtime, { kind: 'block.insert', parent: page, content: 'hello hello graph' })).focus!;

    const results = await runtime.query<{ uuid: string; score: number }[]>('search.keyword', { term: 'hello' });
    // Both committed blocks match; the one containing 'hello' twice ranks first.
    expect(results.map(r => r.uuid)).toEqual([b, a]);
    expect(results[0]!.score).toBeGreaterThan(results[1]!.score);
    const capped = await runtime.query<{ uuid: string; score: number }[]>('search.keyword', { term: 'hello', limit: 1 });
    expect(capped).toHaveLength(1);
  } finally { await runtime.close(); }
});

it('surfaces a bounded deterministic graph projection to the UI over the authoritative graph', async () => {
  const path = join(mkdtempSync(join(tmpdir(), 'tessera-proj-ui-')), 'graph.sqlite');
  const runtime = createEditorRuntime(path);
  try {
    const page = (await run(runtime, { kind: 'page.create', title: 'Hub' })).focus!;
    const root = (await run(runtime, { kind: 'block.insert', parent: page, content: 'See [[Target]]' })).focus!;
    const target = (await run(runtime, { kind: 'block.insert', parent: page, content: 'Target' })).focus!;

    const projection = await runtime.query<{ nodes: readonly string[]; edges: unknown[] }>('graph.projection', { root: root as UUID, maxNodes: 2, maxEdges: 1 });
    expect(projection.nodes).toContain(root);
    expect(projection.nodes.length).toBeLessThanOrEqual(2);
    expect(projection.edges.length).toBeLessThanOrEqual(1);
  } finally { await runtime.close(); }
});