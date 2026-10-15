import { it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WORKSPACE_SECTIONS, createSectionProviderController } from '../../apps/web/src/workspace-sections.js';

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
