import { expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WORKSPACE_SECTIONS } from '../../apps/web/src/workspace-sections.js';
import { sectionForPath, projectSection, createSectionProviderController } from '../../apps/web/src/workspace-sections.js';

it('WS08 both project regions render the same validated canonical projection', () => {
  const props = { context: { section: 'projects', path: '/projects', revision: 1, generation: 3 } as const, children: null,
    projection: { status: 'ready', nodes: [{ uuid: '00000000-0000-4000-8000-000000000101', title: 'Real project' }] } as const };
  for (const region of [WORKSPACE_SECTIONS[1].navigator, WORKSPACE_SECTIONS[1].main]) {
    const html = renderToStaticMarkup(createElement(region, props));
    expect(html).toContain('Real project'); expect(html).toContain(props.projection.nodes[0].uuid);
    expect(html).toContain('data-generation="3"');
    expect(html).toContain('data-revision="1"');
  }
});

it('WS06 namespace projection preserves canonical identity', () => {
  const ordinary = { kind: 'page' as const, uuid: '00000000-0000-4000-8000-000000000101', content: '2026-10-14' };
  const day = { kind: 'page' as const, uuid: '00000000-0000-4000-8000-000000000102', content: '2026-10-14', journalDate: '2026-10-14' };
  const snapshot = { pages: [ordinary, day], blocks: [], revision: 7, canUndo: false, canRedo: false };
  expect(projectSection('knowledge', snapshot).pages).toEqual([ordinary]);
  expect(projectSection('journal', snapshot).pages).toEqual([day]);
  expect(snapshot.revision).toBe(7);
  expect(sectionForPath(`/pages/${ordinary.uuid}`, 'journal')).toBe('knowledge');
  expect(sectionForPath('/settings', 'knowledge')).toBe('knowledge');
});

it('WS08 available provider publishes one immutable projection for the context', async () => {
  const node = { uuid: '00000000-0000-4000-8000-000000000101', title: 'Project A' };
  const controller = createSectionProviderController();
  const context = { section: 'projects', path: '/projects', revision: 7, generation: 1 } as const;
  await controller.load(context, async () => ({ status: 'ready', nodes: [node] }));
  expect(controller.snapshot()).toEqual({ context, projection: { status: 'ready', nodes: [node] } });
  expect(Object.isFrozen(controller.snapshot()?.projection)).toBe(true);
  expect(controller.snapshot()?.projection.status).toBe('ready');
});

it('WS10 stale provider completion cannot overwrite a newer generation', async () => {
  const controller = createSectionProviderController();
  let resolve!: (value: unknown) => void;
  const first = controller.load({ section: 'journal', path: '/journal', revision: 7, generation: 1 }, () => new Promise(done => { resolve = done; }));
  const latest = { section: 'knowledge', path: '/knowledge', revision: 7, generation: 2 } as const;
  await controller.load(latest, async () => ({ status: 'ready', nodes: [] }));
  resolve({ status: 'ready', nodes: [{ uuid: '00000000-0000-4000-8000-000000000101', title: 'Old' }] });
  await first;
  expect(controller.snapshot()?.context).toEqual(latest);
});
