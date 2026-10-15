import { asUUID, parseWorkspaceProjection, parseWorkspaceQuery, projectJournalRegistry, validWorkspaceDate, workspaceScope } from '@tessera-ts/domain';
import type { EditorSnapshot, GraphValue, ProjectJournalEntity, WorkspaceQuery, UUID } from '@tessera-ts/domain';
import type { GraphDatabase } from '@tessera-ts/graph-db';
import { createAuthoritativeQueryService } from './query-service.js';
import { projectJournalKind } from './project-journal-runtime.js';

const r = projectJournalRegistry;
const attr = (uuid: UUID) => `:property/value/${uuid}`;
const capabilities = { projectJournalVersion: 1, createProject: true, capture: true };
const one = (e: ProjectJournalEntity, key: string): GraphValue | undefined => { const v = e.attributes[key] ?? []; if (v.length > 1) throw new Error('CARDINALITY_VIOLATION'); return v[0]; };
function refs(e: ProjectJournalEntity, key: string): UUID[] { return (e.attributes[key] ?? []).map(v => { if (typeof v !== 'object' || v.type !== 'entity') throw new Error('TYPED_REFERENCE_REQUIRED'); return v.uuid; }).sort(); }
function scalar(e: ProjectJournalEntity, key: string): string { const value = one(e, key); if (typeof value !== 'string') throw new Error('INVALID_WORKSPACE_SCALAR'); return value; }
function task(e: ProjectJournalEntity) {
  const value: Record<string, string> = { status: scalar(e, ':task/status') };
  for (const key of ['priority', 'scheduled', 'deadline', 'repeat']) { const item = one(e, `:task/${key}`); if (item !== undefined) { if (typeof item !== 'string') throw new Error('INVALID_TASK_VALUE'); value[key] = item; } }
  return value;
}
/** Reads only immutable owned facts; public selection stays in the existing Datalog evaluator. */
export async function queryWorkspace(ports: { graph: GraphDatabase; graphId: UUID; snapshot(): Promise<EditorSnapshot> }, name: string, input: unknown) {
  const query = parseWorkspaceQuery(name, input);
  if (query.name !== 'workspace.identity' && query.input.graphId !== ports.graphId) throw new Error('FOREIGN_GRAPH');
  const source = await ports.graph.scan(['*']); const state = await ports.snapshot(); const byId = new Map(source.map(e => [e.uuid, e]));
  const base = { protocolVersion: 1, graphId: ports.graphId, revision: state.revision, scope: workspaceScope(query), snapshot: state };
  const select = (find: string[], where: unknown[], inputs: unknown[] = []) => {
    // These are fixed worker-owned clause ASTs with literal attributes. Keep every mentioned
    // column, including nested negative/legacy clauses; Datalog still selects all entities/rows.
    // Full source and snapshot above remain unchanged for metadata and owned rich content.
    const attributes = new Set<string>();
    const collect = (term: unknown): void => {
      if (Array.isArray(term)) term.forEach(collect);
      else if (typeof term === 'string' && term.startsWith(':')) attributes.add(term);
    };
    collect(where);
    const querySource = source.map(entity => ({ ...entity,
      attributes: Object.fromEntries(Object.entries(entity.attributes).filter(([attribute]) => attributes.has(attribute))) }));
    const service = createAuthoritativeQueryService({ scan: async () => querySource }, { maxIntermediateRows: 2_000_000, maxResults: 1001 });
    return service.query<readonly (readonly unknown[])[]>('query.datalog', { query: JSON.stringify({ find, where }), inputs });
  };
  const typedIds = async (kind: keyof typeof r) => (await select(['?uuid'], [['?uuid', ':entity/class', '$0'], ['not', ['?uuid', ':outliner/deleted', true]]], [r[kind]])).map(row => asUUID(row[0]));
  const projects = async () => {
    const ids = (await Promise.all((['group', 'initiative', 'project'] as const).map(typedIds))).flat();
    if (new Set(ids).size !== ids.length) throw new Error('AMBIGUOUS_RESERVED_KIND');
    const nodes = ids.map(uuid => {
      const e = byId.get(uuid)!; const kind = projectJournalKind(e); const parent = refs(e, attr(r.parent)); if (parent.length > 1) throw new Error('CARDINALITY_VIOLATION');
      const description = one(e, attr(r.description)); if (description !== undefined && typeof description !== 'string') throw new Error('INVALID_PROJECT_DESCRIPTION');
      return { uuid, nodeKind: kind, name: scalar(e, ':outliner/content'), order: scalar(e, attr(r.order)), ...(parent[0] ? { parent: parent[0] } : {}), ...(description !== undefined ? { description } : {}) };
    }).sort((a, b) => compare(a.order, b.order) || compare(a.uuid, b.uuid));
    const byUuid = new Map(nodes.map(node => [node.uuid, node]));
    for (const node of nodes) {
      const visited = new Set<UUID>(); let cursor: typeof node | undefined = node;
      while (cursor) {
        if (visited.has(cursor.uuid)) throw new Error('PROJECT_CYCLE'); visited.add(cursor.uuid);
        if (cursor.parent && !byUuid.has(cursor.parent)) throw new Error('PROJECT_PARENT_NOT_FOUND');
        cursor = cursor.parent ? byUuid.get(cursor.parent) : undefined;
      }
    }
    return nodes;
  };
  const eventData = (uuid: UUID) => {
    const e = byId.get(uuid)!; const kind = projectJournalKind(e); const localTime = one(e, attr(r.localTime));
    const roots = state.blocks.filter(b => b.parent === uuid && b.page === uuid);
    const roles = kind === 'meeting' ? ['notes', 'minutes'] as const : ['notes'] as const;
    const fields = roles.map(role => {
      const candidates = roots.filter(b => one(byId.get(asUUID(b.uuid))!, attr(r.fieldRole)) === role);
      if (candidates.length !== 1 || candidates[0]!.content !== (role === 'notes' ? 'Заметки' : 'Протокол')) return undefined;
      const root = candidates[0]!; return { role, rootUuid: root.uuid, children: state.blocks.filter(b => b.parent === root.uuid && b.page === uuid).sort((a, b) => compare(a.order, b.order) || compare(a.uuid, b.uuid)).map(b => b.uuid) };
    });
    const valid = fields.every(f => f !== undefined) && roots.length === roles.length;
    return { uuid, eventKind: kind, displayTitle: scalar(e, attr(r.displayTitle)), recordingDate: scalar(e, attr(r.recordingDate)),
      ...(localTime !== undefined ? { localTime } : {}), projects: refs(e, attr(r.projects)), participants: refs(e, attr(r.participants)),
      ...(kind === 'task' ? { task: task(e) } : {}), fields: valid ? fields : [], fieldStatus: valid ? 'valid' : 'raw-fallback' };
  };
  if (query.name === 'workspace.identity') return parseWorkspaceProjection({ ...base, capabilities });
  if (query.name === 'workspace.projects.tree') {
    const nodes = await projects(); if (nodes.length > query.input.limit) throw new Error('QUERY_LIMIT projects'); return parseWorkspaceProjection({ ...base, capabilities, nodes });
  }
  if (query.name === 'workspace.event') {
    const candidate = (await Promise.all((['note', 'meeting', 'task'] as const).map(kind => select(['?uuid'], [['?uuid', ':entity/class', '$0'], ['?uuid', ':outliner/kind', 'page'], ['not', ['?uuid', ':outliner/deleted', true]], ['pred', '=', '?uuid', '$1']], [r[kind], query.input.uuid])))).flat();
    if (candidate.length > 1) throw new Error('AMBIGUOUS_RESERVED_KIND');
    return parseWorkspaceProjection(candidate.length ? { ...base, status: 'found', event: eventData(query.input.uuid) } : { ...base, status: 'absent' });
  }
  return journal(query);

  async function journal(query: Extract<WorkspaceQuery, { name: 'workspace.journal' }>) {
    const input = query.input; const window = dateWindow(input.from, input.to); const projectionRows = new Map<string, Record<string, unknown> & { eventUuid: UUID; date: string; roles: string[]; localTime?: string }>();
    let selectedProjects: UUID[] | undefined;
    if (input.scope.kind === 'project') {
      const selectedUuid = input.scope.uuid; const nodes = await projects(); const selected = nodes.find(p => p.uuid === selectedUuid); if (!selected) throw new Error('PROJECT_NOT_FOUND');
      selectedProjects = [selected.uuid];
      if (input.scope.includeDescendants) { let changed = true; const visited = new Set(selectedProjects); while (changed) { changed = false; for (const node of nodes) if (node.parent && visited.has(node.parent) && !visited.has(node.uuid)) { visited.add(node.uuid); changed = true; } } selectedProjects = [...visited]; }
    }
    const membership = selectedProjects ? selectedProjects.map(uuid => ['?uuid', attr(r.projects), uuid]) : undefined;
    for (const kind of input.kinds) {
      for (const [role, dateAttribute] of [['Recorded', attr(r.recordingDate)], ...(kind === 'task' ? [['Start', ':task/scheduled'], ['Due', ':task/deadline']] : [])] as [string, string][]) {
        const where: unknown[] = [['?uuid', ':entity/class', '$0'], ['?uuid', dateAttribute, '?date'], ['pred', 'includes?', '$1', '?date'], ['not', ['?uuid', ':outliner/deleted', true]]];
        if (membership) where.push(['or', ...membership]); if (input.withoutProject) where.push(['not', ['?uuid', attr(r.projects), '?anyProject']]);
        for (const [rawUuid, rawDate] of await select(['?uuid', '?date'], where, [r[kind], window])) {
          const uuid = asUUID(rawUuid); if (typeof rawDate !== 'string' || !validWorkspaceDate(rawDate)) throw new Error('EVENT_DATE_INVALID');
          const key = `${uuid}/${rawDate}`; const existing = projectionRows.get(key);
          if (existing) { if (!existing.roles.includes(role)) existing.roles.push(role); continue; }
          const e = byId.get(uuid)!; const metadata = eventData(uuid); if (metadata.eventKind !== kind) throw new Error('AMBIGUOUS_RESERVED_KIND');
          const localTime = one(e, attr(r.localTime)); if (localTime !== undefined && typeof localTime !== 'string') throw new Error('EVENT_TIME_INVALID');
          projectionRows.set(key, { eventUuid: uuid, date: rawDate, roles: [role], kind, displayTitle: metadata.displayTitle, projects: metadata.projects,
            ...(localTime !== undefined ? { localTime } : {}), ...(kind === 'task' ? { task: task(e) } : {}) });
        }
      }
    }
    const rows = [...projectionRows.values()].sort((a, b) => compare(b.date, a.date) || compare(a.localTime ?? '99:99', b.localTime ?? '99:99') || compare(a.eventUuid, b.eventUuid));
    if (rows.length > input.limit) throw new Error('QUERY_LIMIT journal');
    const days = new Map<string, { date: string; legacyDayUuid?: UUID; legacyRoots: string[] }>(); for (const row of rows) days.set(row.date, { date: row.date, legacyRoots: [] });
    if (input.scope.kind === 'all') {
      const legacy = await select(['?day', '?date'], [['?day', ':journal/date', '?date'], ['?day', ':outliner/kind', 'page'], ['not', ['?day', ':outliner/deleted', true]], ['pred', 'includes?', '$0', '?date']], [window]);
      for (const [rawDay, rawDate] of legacy) {
        const uuid = asUUID(rawDay); if (typeof rawDate !== 'string' || !validWorkspaceDate(rawDate)) throw new Error('LEGACY_DATE_INVALID');
        const rootIds = new Set((await select(['?root'], [['?root', ':outliner/parent', '$0'], ['?root', ':outliner/page', '$0'], ['not', ['?root', ':outliner/deleted', true]]], [uuid])).map(row => asUUID(row[0])));
        const roots = state.blocks.filter(b => rootIds.has(asUUID(b.uuid))).sort((a, b) => compare(a.order, b.order) || compare(a.uuid, b.uuid)).map(b => b.uuid);
        if (!roots.length) continue; const prior = days.get(rawDate); if (prior?.legacyDayUuid) throw new Error('LEGACY_DATE_CONFLICT');
        days.set(rawDate, { date: rawDate, legacyDayUuid: uuid, legacyRoots: roots });
      }
    }
    if (days.size > 1000) throw new Error('QUERY_LIMIT days');
    return parseWorkspaceProjection({ ...base, rows, days: [...days.values()].sort((a, b) => compare(b.date, a.date)) });
  }
}
function compare(a: string, b: string): number { return a < b ? -1 : a > b ? 1 : 0; }
/** Fixed-width date membership is passed to Datalog; excessive calendar work fails before results. */
function dateWindow(from: string, to: string): string {
  const values: string[] = []; let current = from;
  while (current <= to) {
    if (values.length >= 10_000) throw new Error('QUERY_LIMIT date window'); values.push(current);
    let [year, month, day] = current.split('-').map(Number) as [number, number, number];
    const max = month === 2 ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
    if (++day > max) { day = 1; if (++month > 12) { month = 1; year++; } }
    current = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (year > 9999) break;
  }
  return values.join('\n');
}
