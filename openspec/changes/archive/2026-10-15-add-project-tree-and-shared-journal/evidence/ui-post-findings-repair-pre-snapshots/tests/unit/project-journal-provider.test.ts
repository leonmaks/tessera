import { it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WORKSPACE_SECTIONS, createSectionProviderController } from '../../apps/web/src/workspace-sections.js';
import { parseWorkspaceProjection } from '@tessera-ts/domain';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { createProjectProvider } from '../../apps/web/src/project-provider.js';
import { defaultJournalFilters } from '../../apps/web/src/project-journal-view-state.js';
import { id, project, capture, legacy } from '../support/project-journal-runtime.js';

async function realProvider(runtime: ReturnType<typeof createEditorRuntime>) {
  let snapshot = await runtime.read();
  const query = async (name: string, input: unknown) => {
    const result = parseWorkspaceProjection(await runtime.query(name, input)); snapshot = result.snapshot; return result;
  };
  return { ...createProjectProvider({ snapshot: () => snapshot, workspaceIdentity: () => query('workspace.identity', {}), workspaceQuery: query }),
    refresh: async () => { snapshot = await runtime.read(); } };
}

it.each(['journal', 'journal/event'] as const)('missing scoped owner publishes a current read-only frame: %s', async suffix => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const provider = await realProvider(runtime); const missing = id();
    const path = `/projects/${missing}/${suffix === 'journal' ? 'journal' : `journal/${id()}`}`;
    const before = await runtime.read(); await provider.load(path, defaultJournalFilters());
    expect(provider.snapshot().status).toBe('ready');
    expect(provider.snapshot().frame?.path).toBe(path); expect(provider.snapshot().frame?.revision).toBe(before.revision);
    expect(provider.snapshot().frame?.journal).toBeUndefined(); expect(provider.snapshot().frame?.event).toBeUndefined();
    expect(await runtime.read()).toEqual(before);
  } finally { await runtime.close(); }
});

it('same-path removed project replaces the stale frame with its committed absence', async () => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const p = await project(runtime, 'Removed owner'); const provider = await realProvider(runtime); const path = `/projects/${p}/journal`;
    await provider.load(path, defaultJournalFilters()); expect(provider.snapshot().frame?.tree.nodes.some(node => node.uuid === p)).toBe(true);
    await legacy(runtime, { kind: 'history.undo' }); const after = await runtime.read(); await provider.refresh(); await provider.load(path, defaultJournalFilters());
    expect(provider.snapshot().status).toBe('ready'); expect(provider.snapshot().frame?.revision).toBe(after.revision);
    expect(provider.snapshot().frame?.tree.nodes.some(node => node.uuid === p)).toBe(false); expect(provider.snapshot().frame?.journal).toBeUndefined();
    expect(await runtime.read()).toEqual(after);
  } finally { await runtime.close(); }
});

it.each(['journal', 'event'] as const)('group owner cannot expose an editable descendant journal: %s', async suffix => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const g = await project(runtime, 'Group', 'group'); const p = await project(runtime, 'Child', 'project', g); const e = await capture(runtime, 'note', [p]);
    const provider = await realProvider(runtime); const before = await runtime.read();
    await provider.load(`/projects/${g}/journal${suffix === 'event' ? `/${e.uuid}` : ''}`, { ...defaultJournalFilters(), includeDescendants: true });
    expect(provider.snapshot().status).toBe('ready'); expect(provider.snapshot().frame?.revision).toBe(before.revision);
    expect(provider.snapshot().frame?.journal).toBeUndefined(); expect(provider.snapshot().frame?.event).toBeUndefined();
    expect(await runtime.read()).toEqual(before);
  } finally { await runtime.close(); }
});

it('PJ01 ready Projects mounts its coherent supplied UI, retaining flat legacy provider compatibility', () => {
  const context = { section: 'projects', path: '/projects', revision: 1, generation: 1 } as const;
  const html = renderToStaticMarkup(createElement(WORKSPACE_SECTIONS[1].main, {
    context, projection: { status: 'ready', nodes: [] }, children: createElement('button', null, 'Создать проект'),
  }));
  expect(html).toContain('Создать проект');
  expect(html).not.toContain('Раздел проектов пока недоступен');
});

it('PJ50 genuinely missing provider stays unavailable and does not fabricate a catalog', async () => {
  const controller = createSectionProviderController();
  await controller.load({ section: 'projects', path: '/projects', revision: 1, generation: 1 });
  expect(controller.snapshot()?.projection).toEqual({ status: 'unavailable' });
});
