import { parseRoute, parseWorkspaceProjection, stableJson } from '@tessera-ts/domain';
import type { WorkspaceProjection, EditorSnapshot } from '@tessera-ts/domain';
import type { JournalFilters } from './project-journal-view-state.js';

export type ProjectsProjection = Extract<WorkspaceProjection, { nodes: unknown }>;
export type JournalProjection = Extract<WorkspaceProjection, { rows: unknown }>;
export type EventProjection = Extract<WorkspaceProjection, { event: unknown }>;
export type ProjectNode = ProjectsProjection['nodes'][number];
export type JournalRow = JournalProjection['rows'][number];
export type EventMetadata = EventProjection['event'];
export interface ProjectFrame {
  readonly graphId: string; readonly revision: number; readonly generation: number; readonly path: string;
  readonly snapshot: EditorSnapshot; readonly tree: ProjectsProjection; readonly journal?: JournalProjection;
  readonly event?: EventMetadata; readonly eventAbsent?: boolean;
  readonly scopeUnavailable?: true;
}
interface Port {
  snapshot(): EditorSnapshot;
  workspaceIdentity(): Promise<WorkspaceProjection>;
  workspaceQuery(name: string, input: unknown): Promise<WorkspaceProjection>;
}
export interface ProjectProviderState { readonly status: 'loading' | 'ready' | 'unavailable' | 'error'; readonly frame?: ProjectFrame; readonly error?: string }

/** Read-only validated worker projections. Cache entries are immutable frames, never graph authority. */
export function createProjectProvider(port: Port) {
  let state: ProjectProviderState = Object.freeze({ status: 'loading' }); let generation = 0;
  let graphId: string | undefined; let knownRevision = -1;
  const cache = new Map<string, ProjectFrame>(); const listeners = new Set<() => void>();
  function publish(next: ProjectProviderState) { state = Object.freeze(next); for (const listener of listeners) listener(); }
  function know(revision: number) { if (revision > knownRevision) { knownRevision = revision; cache.clear(); } }
  return {
    snapshot: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    cancel() { generation++; },
    async load(path: string, filters: JournalFilters, captureUuid?: string) {
      const token = ++generation; const key = stableJson({ path, filters, captureUuid: captureUuid ?? null }); know(port.snapshot().revision);
      const cached = cache.get(key);
      if (cached && cached.graphId === graphId && cached.revision === knownRevision) {
        publish({ status: 'ready', frame: Object.freeze({ ...cached, generation: token }) }); return;
      }
      const previous = state.frame; publish({ status: 'loading', ...(previous ? { frame: previous } : {}) });
      try {
        if (!graphId) { const identity = parseWorkspaceProjection(await port.workspaceIdentity());
          if (identity.scope.kind !== 'identity' || !('capabilities' in identity)) throw new Error('WORKSPACE_IDENTITY_INVALID');
          graphId = identity.graphId; know(identity.revision);
        }
        const graph = graphId;
        for (let attempt = 0; attempt < 3; attempt++) {
          const tree = parseWorkspaceProjection(await port.workspaceQuery('workspace.projects.tree', { graphId: graph }));
          if (!('nodes' in tree)) throw new Error('PROJECT_PROJECTION_INVALID');
          const route = parseRoute(path); let event: EventMetadata | undefined; let eventAbsent = false;
          const projectUuid = route?.kind === 'project-journal' ? route.uuid : route?.kind === 'project-event' ? route.projectUuid : undefined;
          const scopeUnavailable = !!projectUuid && !tree.nodes.some(node => node.uuid === projectUuid && node.nodeKind !== 'group');
          const eventUuid = route?.kind === 'event' || route?.kind === 'project-event' || route?.kind === 'page' ? route.uuid : captureUuid;
          if (eventUuid && !scopeUnavailable) {
            const item = parseWorkspaceProjection(await port.workspaceQuery('workspace.event', { graphId: graph, uuid: eventUuid }));
            if (item.revision !== tree.revision) { know(item.revision); continue; }
            if ('event' in item) event = item.event; else eventAbsent = true;
          }
          let journal: JournalProjection | undefined;
          if (!scopeUnavailable && (projectUuid || route?.kind === 'journal-feed' || route?.kind === 'journal-day')) {
            const scopedEvent = route?.kind === 'project-event';
            const date = route?.kind === 'journal-day' ? route.date : scopedEvent ? event?.recordingDate : undefined;
            const query = parseWorkspaceProjection(await port.workspaceQuery('workspace.journal', { graphId: graph,
              scope: projectUuid ? { kind: 'project', uuid: projectUuid, includeDescendants: filters.includeDescendants } : { kind: 'all' },
              from: date ?? filters.from, to: date ?? filters.to,
              kinds: scopedEvent || filters.kind === 'all' ? ['note', 'meeting', 'task'] : [filters.kind],
              withoutProject: !projectUuid && filters.withoutProject }));
            if (!('rows' in query)) throw new Error('JOURNAL_PROJECTION_INVALID');
            if (query.revision !== tree.revision) { know(query.revision); continue; } journal = query;
          }
          if (tree.graphId !== graph || tree.revision < port.snapshot().revision) { know(port.snapshot().revision); continue; }
          know(tree.revision);
          const frame: ProjectFrame = Object.freeze({ graphId: graph, revision: tree.revision, generation: token, path, snapshot: tree.snapshot, tree,
            ...(journal ? { journal } : {}), ...(event ? { event } : {}), ...(eventAbsent ? { eventAbsent } : {}), ...(scopeUnavailable ? { scopeUnavailable: true as const } : {}) });
          cache.set(key, frame); if (cache.size > 8) cache.delete(cache.keys().next().value!);
          if (token === generation) publish({ status: 'ready', frame }); return;
        }
        throw new Error('Проекция изменилась во время чтения. Повторите загрузку.');
      } catch (error) {
        if (token !== generation) return;
        const reason = error instanceof Error ? error.message : String(error);
        if (!previous && /UNKNOWN_QUERY|UNKNOWN_WORKSPACE_QUERY|unsupported graph capability/i.test(reason)) publish({ status: 'unavailable' });
        else publish({ status: 'error', error: reason, ...(previous ? { frame: previous } : {}) });
      }
    },
  };
}
