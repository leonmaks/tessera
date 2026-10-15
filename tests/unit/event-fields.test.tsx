import { it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WORKSPACE_SECTIONS } from '../../apps/web/src/workspace-sections.js';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { id, capture, event, rows, record, legacy, doc } from '../support/project-journal-runtime.js';
import { parseWorkspaceProjection } from '@tessera-ts/domain';
import { EventCard } from '../../apps/web/src/event-card.js';

it.each(['note', 'task', 'meeting'] as const)('participant controls match the validated event kind: %s', async kind => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const e = await capture(runtime, kind); const frame = parseWorkspaceProjection(await event(runtime, e.uuid));
    if (!('event' in frame) || !frame.event) throw new Error('Missing seeded event');
    const before = await runtime.read();
    const html = renderToStaticMarkup(createElement(EventCard, { event: frame.event, nodes: [], pages: before.pages,
      semantic: () => {}, renderField: () => null, expanded: () => false, disclose: () => {} }));
    if (kind === 'meeting') expect(html).toContain('Добавить участника'); else expect(html).not.toContain('Добавить участника');
    expect(await runtime.read()).toEqual(before);
  } finally { await runtime.close(); }
});

it('PJ29 ready project shell preserves canonical Notes and Minutes field slots', async () => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const e = await capture(runtime, 'meeting'); await legacy(runtime, { kind: 'block.content.set', uuid: e.body, document: doc('Notes') });
    await legacy(runtime, { kind: 'block.content.set', uuid: e.minutesBody, document: doc('Minutes') });
    const frame = await event(runtime, e.uuid); const metadata = record(frame.event); const snapshot = await runtime.read();
    const children = rows(metadata.fields).map(field => createElement('section', { key: String(field.rootUuid), 'data-field-root': String(field.rootUuid) },
      createElement('button', { 'aria-expanded': field.role === 'notes' }, field.role === 'notes' ? 'Заметки' : 'Протокол'),
      ...(field.children as string[]).map(uuid => createElement('div', { key: uuid, 'data-block': uuid }, snapshot.blocks.find(b => b.uuid === uuid)?.content))));
    const html = renderToStaticMarkup(createElement(WORKSPACE_SECTIONS[1].main, {
      context: { section: 'projects', path: '/projects', revision: snapshot.revision, generation: 1 }, projection: { status: 'ready', nodes: [] }, children,
    }));
    expect(html).toContain(e.body); expect(html).toContain(e.minutesBody); expect(html).toContain('Notes'); expect(html).toContain('Minutes');
    expect(await runtime.read()).toEqual(snapshot);
  } finally { await runtime.close(); }
});

it('PJ31 participant values remain UUID references and resolve current page labels', async () => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const u = (await legacy(runtime, { kind: 'page.create', title: 'Person' })).focus!; const e = await capture(runtime, 'meeting', [], { participants: [u,u] });
    const before = record((await event(runtime, e.uuid)).event); expect(before.participants).toEqual([u]);
    await legacy(runtime, { kind: 'page.rename', uuid: u, title: 'Renamed Person' });
    const after = await event(runtime, e.uuid); expect(record(after.event).participants).toEqual([u]);
    expect((await runtime.read()).pages.find(p => p.uuid === u)?.content).toBe('Renamed Person');
  } finally { await runtime.close(); }
});
