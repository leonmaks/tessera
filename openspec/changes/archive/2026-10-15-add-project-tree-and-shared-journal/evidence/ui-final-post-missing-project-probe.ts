import { randomUUID } from 'node:crypto';
import { createEditorRuntime } from '../../../../packages/graph-worker/src/editor-runtime.js';
import { parseWorkspaceProjection } from '@tessera-ts/domain';
import { createProjectProvider } from '../../../../apps/web/src/project-provider.js';
import { defaultJournalFilters } from '../../../../apps/web/src/project-journal-view-state.js';

const runtime = createEditorRuntime(':memory:');
try {
  let snapshot = await runtime.read();
  const query = async (name: string, input: unknown) => {
    const frame = parseWorkspaceProjection(await runtime.query(name, input));
    snapshot = frame.snapshot;
    return frame;
  };
  const missing = randomUUID();
  for (const path of [`/projects/${missing}`, `/projects/${missing}/journal`, `/projects/${missing}/journal/${randomUUID()}`]) {
    const provider = createProjectProvider({ snapshot: () => snapshot,
      workspaceIdentity: () => query('workspace.identity', {}), workspaceQuery: query });
    const before = snapshot.revision;
    await provider.load(path, defaultJournalFilters());
    const state = provider.snapshot();
    console.log(JSON.stringify({ path, status: state.status, frame: !!state.frame, framePath: state.frame?.path,
      error: state.error, beforeRevision: before, afterRevision: (await runtime.read()).revision }));
  }
  const identity = await query('workspace.identity', {});
  const uuid = randomUUID();
  await runtime.execute({ kind: 'workspace.command', protocolVersion: 1, graphId: identity.graphId,
    operationId: randomUUID(), expectedRevision: identity.revision,
    command: { kind: 'project.create', uuid, name: 'POST removed project', nodeKind: 'project' } });
  snapshot = await runtime.read();
  const path = `/projects/${uuid}/journal`;
  const provider = createProjectProvider({ snapshot: () => snapshot,
    workspaceIdentity: () => query('workspace.identity', {}), workspaceQuery: query });
  await provider.load(path, defaultJournalFilters());
  console.log(JSON.stringify({ stage: 'live-before-undo', status: provider.snapshot().status,
    revision: provider.snapshot().frame?.revision, projectVisible: provider.snapshot().frame?.tree.nodes.some(node => node.uuid === uuid) }));
  await runtime.execute({ operationId: randomUUID(), revision: snapshot.revision, command: { kind: 'history.undo' } });
  snapshot = await runtime.read();
  await provider.load(path, defaultJournalFilters());
  console.log(JSON.stringify({ stage: 'same-path-after-undo', status: provider.snapshot().status,
    error: provider.snapshot().error, framePath: provider.snapshot().frame?.path,
    frameRevision: provider.snapshot().frame?.revision, actualRevision: snapshot.revision,
    projectVisible: provider.snapshot().frame?.tree.nodes.some(node => node.uuid === uuid),
    actualProjectLive: snapshot.pages.some(page => page.uuid === uuid) }));
  const group = randomUUID(), child = randomUUID(), event = randomUUID();
  for (const command of [
    { kind: 'project.create', uuid: group, name: 'POST group', nodeKind: 'group' },
    { kind: 'project.create', uuid: child, name: 'POST child', nodeKind: 'project', parent: group },
    { kind: 'event.create', uuid: event, eventKind: 'note', recordingDate: '2031-03-19', projects: [child], notesRoot: randomUUID(), body: randomUUID() },
  ]) await runtime.execute({ kind: 'workspace.command', protocolVersion: 1, graphId: identity.graphId,
    operationId: randomUUID(), expectedRevision: (await runtime.read()).revision, command });
  snapshot = await runtime.read();
  const groupPath = `/projects/${group}/journal/${event}`;
  const groupProvider = createProjectProvider({ snapshot: () => snapshot,
    workspaceIdentity: () => query('workspace.identity', {}), workspaceQuery: query });
  await groupProvider.load(groupPath, { ...defaultJournalFilters(), includeDescendants: true });
  const groupState = groupProvider.snapshot();
  console.log(JSON.stringify({ stage: 'group-scoped-event-with-rollup', status: groupState.status,
    ownerKind: groupState.frame?.tree.nodes.find(node => node.uuid === group)?.nodeKind,
    eventFound: groupState.frame?.event?.uuid === event,
    scopedMismatchExpression: !groupState.frame?.journal?.rows.some(row => row.eventUuid === event),
    eventDirectlyLinkedToGroup: groupState.frame?.event?.projects.includes(group),
    actualRevision: snapshot.revision }));
} finally { await runtime.close(); }
