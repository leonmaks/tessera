import { randomUUID } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEditorRuntime } from '../../../../packages/graph-worker/src/editor-runtime.js';
import { parseWorkspaceProjection, parseWorkspaceReply } from '@tessera-ts/domain';
import { EventCard } from '../../../../apps/web/src/event-card.js';
import { createProjectCapture } from '../../../../apps/web/src/project-capture.js';

const runtime = createEditorRuntime(':memory:');
try {
  const identity = parseWorkspaceProjection(await runtime.query('workspace.identity', {}));
  await runtime.execute({ operationId: randomUUID(), revision: (await runtime.read()).revision,
    command: { kind: 'page.create', title: 'POST participant page' } });
  const participant = (await runtime.read()).pages.find(page => page.content === 'POST participant page')!.uuid;
  for (const eventKind of ['note', 'task'] as const) {
    const uuid = randomUUID();
    await runtime.execute({ kind: 'workspace.command', protocolVersion: 1, graphId: identity.graphId,
      operationId: randomUUID(), expectedRevision: (await runtime.read()).revision,
      command: { kind: 'event.create', uuid, eventKind, recordingDate: '2031-03-19', notesRoot: randomUUID(), body: randomUUID() } });
    const frame = parseWorkspaceProjection(await runtime.query('workspace.event', { graphId: identity.graphId, uuid }));
    if (!('event' in frame)) throw new Error('Probe setup lacks event');
    const html = renderToStaticMarkup(createElement(EventCard, { event: frame.event, nodes: [], pages: frame.snapshot.pages,
      semantic: () => {}, renderField: () => null, expanded: () => false, disclose: () => {} }));
    const coordinator = createProjectCapture({ identity: () => ({ graphId: identity.graphId, revision: frame.revision }),
      execute: async request => parseWorkspaceReply(await runtime.execute(request)), refresh: async () => {}, persist: () => {}, changed: () => {}, error: () => {}, recoverBody: () => {} });
    coordinator.stage({ kind: 'event.metadata', uuid, participants: [participant] });
    let error: string | undefined;
    try { await coordinator.drain(); } catch (value) { error = String(value); }
    console.log(JSON.stringify({ eventKind, participantSelectorRendered: html.includes('aria-label="Добавить участника"'),
      error, activeOperationsAfterRejection: coordinator.active().length, beforeRevision: frame.revision, afterRevision: (await runtime.read()).revision }));
  }
} finally { await runtime.close(); }
