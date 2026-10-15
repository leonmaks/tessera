import { z } from 'zod';
import { asUUID, stableJson } from './transactions.js';
import { parseProjectJournalRequest } from './project-journals.js';
import type { ProjectJournalRequest } from './project-journals.js';
import { editorSnapshotSchema } from './editor-protocol.js';

const uuid = z.uuid().transform(value => asUUID(value));
const revision = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export function validWorkspaceDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const max = month === 2 ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
  return year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= max;
}
const date = z.string().refine(validWorkspaceDate, 'INVALID_CALENDAR_DATE');
const localTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const kinds = ['note', 'meeting', 'task'] as const;
const kind = z.enum(kinds);
const uuidList = z.array(uuid).max(1000).refine(list => new Set(list).size === list.length, 'DUPLICATE_UUID');
const bound = z.number().int().min(1).max(1000);
const selection = z.discriminatedUnion('kind', [z.strictObject({ kind: z.literal('all') }), z.strictObject({ kind: z.literal('project'), uuid, includeDescendants: z.boolean().default(false) })]);
const journalInput = z.strictObject({ graphId: uuid, scope: selection, from: date, to: date,
  kinds: z.array(kind).min(1).max(3).refine(items => new Set(items).size === items.length, 'DUPLICATE_KIND').default([...kinds]).transform(items => kinds.filter(k => items.includes(k))),
  withoutProject: z.boolean().default(false), limit: bound.default(1000)
}).refine(input => input.from <= input.to, 'INVALID_DATE_RANGE').refine(input => input.scope.kind === 'all' || !input.withoutProject, 'WITHOUT_PROJECT_SCOPE_INVALID');
const identityInput = z.strictObject({});
const projectsInput = z.strictObject({ graphId: uuid, limit: bound.default(1000) });
const eventInput = z.strictObject({ graphId: uuid, uuid });
export type WorkspaceQuery =
  | { name: 'workspace.identity'; input: z.infer<typeof identityInput> }
  | { name: 'workspace.projects.tree'; input: z.infer<typeof projectsInput> }
  | { name: 'workspace.event'; input: z.infer<typeof eventInput> }
  | { name: 'workspace.journal'; input: z.infer<typeof journalInput> };
export function parseWorkspaceQuery(name: string, input: unknown): WorkspaceQuery {
  switch (name) {
    case 'workspace.identity': return freeze({ name, input: identityInput.parse(input) });
    case 'workspace.projects.tree': return freeze({ name, input: projectsInput.parse(input) });
    case 'workspace.event': return freeze({ name, input: eventInput.parse(input) });
    case 'workspace.journal': return freeze({ name, input: journalInput.parse(input) });
    default: throw new Error('UNKNOWN_WORKSPACE_QUERY');
  }
}
const membership = z.strictObject({ kind: z.enum(['event.project.add', 'event.project.remove']), uuid, projectUuid: uuid });
type WithoutOperation<T> = T extends unknown ? Omit<T, 'operationId'> : never;
export type WorkspaceCommand = WithoutOperation<ProjectJournalRequest> | z.infer<typeof membership>;
const envelope = z.strictObject({ kind: z.literal('workspace.command'), protocolVersion: z.literal(1), graphId: uuid, operationId: uuid, expectedRevision: revision, command: z.record(z.string(), z.unknown()) });
export interface WorkspaceRequest extends Omit<z.infer<typeof envelope>, 'command'> { readonly command: WorkspaceCommand; }
export function parseWorkspaceRequest(raw: unknown): WorkspaceRequest {
  const input = envelope.parse(raw); const command = input.command;
  if (Object.hasOwn(command, 'operationId')) throw new Error('DUPLICATE_OPERATION_ID');
  if (command.kind === 'event.project.add' || command.kind === 'event.project.remove') return freeze({ ...input, command: membership.parse(command) });
  const { operationId: _operationId, ...parsed } = parseProjectJournalRequest({ ...command, operationId: input.operationId });
  return freeze({ ...input, command: parsed });
}
const base = { protocolVersion: z.literal(1), graphId: uuid, revision, snapshot: editorSnapshotSchema };
const reply = z.strictObject({ ...base, operationId: uuid, outcome: z.enum(['applied', 'replayed', 'reversed']), focus: uuid.optional() });
export type WorkspaceReply = z.infer<typeof reply>;
export function parseWorkspaceReply(raw: unknown): WorkspaceReply {
  const value = reply.parse(raw); validateSnapshot(value);
  if (value.focus && ![...value.snapshot.pages, ...value.snapshot.blocks].some(n => n.uuid === value.focus)) throw new Error('FOCUS_NOT_IN_SNAPSHOT');
  return freeze(value);
}
const capabilities = z.strictObject({ projectJournalVersion: z.literal(1), createProject: z.literal(true), capture: z.literal(true) });
const task = z.strictObject({ status: z.string().min(1), priority: z.string().min(1).optional(), scheduled: date.optional(), deadline: date.optional(), repeat: z.literal('daily').optional() });
const project = z.strictObject({ uuid, nodeKind: z.enum(['group', 'initiative', 'project']), name: z.string().min(1), parent: uuid.optional(), order: z.string().min(1), description: z.string().optional() });
const field = z.strictObject({ role: z.enum(['notes', 'minutes']), rootUuid: uuid, children: uuidList });
const event = z.strictObject({ uuid, eventKind: kind, displayTitle: z.string().min(1).max(250), recordingDate: date, localTime: localTime.optional(), projects: uuidList, participants: uuidList,
  task: task.optional(), fields: z.array(field).max(2), fieldStatus: z.enum(['valid', 'raw-fallback']) });
const row = z.strictObject({ eventUuid: uuid, date, roles: z.array(z.enum(['Recorded', 'Start', 'Due'])).min(1).max(3), kind, displayTitle: z.string().min(1).max(250), localTime: localTime.optional(), projects: uuidList, task: task.optional() });
const day = z.strictObject({ date, legacyDayUuid: uuid.optional(), legacyRoots: uuidList });
const identityProjection = z.strictObject({ ...base, scope: z.strictObject({ kind: z.literal('identity') }), capabilities });
const projectsProjection = z.strictObject({ ...base, scope: z.strictObject({ kind: z.literal('projects') }), capabilities, nodes: z.array(project).max(1000) });
const eventScope = z.strictObject({ kind: z.literal('event'), uuid });
const eventProjection = z.union([z.strictObject({ ...base, scope: eventScope, status: z.literal('found'), event }), z.strictObject({ ...base, scope: eventScope, status: z.literal('absent') })]);
const journalScope = z.strictObject({ kind: z.literal('journal'), scope: selection, from: date, to: date, kinds: z.array(kind).min(1).max(3), withoutProject: z.boolean(), limit: bound });
const journalProjection = z.strictObject({ ...base, scope: journalScope, rows: z.array(row).max(1000), days: z.array(day).max(1000) });
const projection = z.union([identityProjection, projectsProjection, eventProjection, journalProjection]);
export type WorkspaceProjection = z.infer<typeof projection>;
export type WorkspaceScope = WorkspaceProjection['scope'];
export function parseWorkspaceScope(raw: unknown): WorkspaceScope {
  return freeze(z.union([identityProjection.shape.scope, projectsProjection.shape.scope, eventScope, journalScope]).parse(raw));
}
export function workspaceScope(query: WorkspaceQuery): WorkspaceScope {
  if (query.name === 'workspace.identity') return { kind: 'identity' };
  if (query.name === 'workspace.projects.tree') return { kind: 'projects' };
  if (query.name === 'workspace.event') return { kind: 'event', uuid: query.input.uuid };
  const { graphId: _graphId, ...scope } = query.input; return { kind: 'journal', ...scope };
}
export function parseWorkspaceProjection(raw: unknown): WorkspaceProjection {
  const value = projection.parse(raw); validateSnapshot(value);
  const pages = new Map(value.snapshot.pages.map(p => [p.uuid, p])); const blocks = new Map(value.snapshot.blocks.map(b => [b.uuid, b]));
  const pageExists = (id: string) => { if (!pages.has(id)) throw new Error('PROJECTION_PAGE_NOT_IN_SNAPSHOT'); };
  if ('nodes' in value) {
    unique(value.nodes.map(n => n.uuid)); for (const node of value.nodes) { pageExists(node.uuid); if (node.parent) pageExists(node.parent); }
  }
  if ('event' in value) {
    const item = value.event; if (value.scope.kind !== 'event' || value.scope.uuid !== item.uuid) throw new Error('EVENT_SCOPE_MISMATCH'); pageExists(item.uuid);
    item.projects.forEach(pageExists); item.participants.forEach(pageExists); unique(item.fields.map(f => f.role));
    if ((item.eventKind === 'task') !== !!item.task) throw new Error('EVENT_TASK_KIND_MISMATCH');
    for (const f of item.fields) {
      const root = blocks.get(f.rootUuid); if (!root || root.parent !== item.uuid || root.page !== item.uuid) throw new Error('FIELD_OWNER_MISMATCH');
      for (const id of f.children) { const child = blocks.get(id); if (!child || child.parent !== root.uuid || child.page !== item.uuid) throw new Error('FIELD_CHILD_MISMATCH'); }
    }
  }
  if ('rows' in value) {
    unique(value.rows.map(r => `${r.eventUuid}/${r.date}`)); unique(value.days.map(d => d.date));
    const scope = value.scope; if (scope.kind !== 'journal') throw new Error('JOURNAL_SCOPE_INVALID');
    const normalized = parseWorkspaceQuery('workspace.journal', { graphId: value.graphId, scope: scope.scope, from: scope.from, to: scope.to, kinds: scope.kinds, withoutProject: scope.withoutProject, limit: scope.limit });
    if (stableJson(workspaceScope(normalized)) !== stableJson(scope) || value.rows.length > scope.limit) throw new Error('JOURNAL_SCOPE_INVALID');
    for (const r of value.rows) {
      pageExists(r.eventUuid); r.projects.forEach(pageExists); unique(r.roles);
      const ordered = ['Recorded', 'Start', 'Due'].filter(role => r.roles.some(item => item === role));
      if (stableJson(ordered) !== stableJson(r.roles) || r.date < scope.from || r.date > scope.to || !scope.kinds.includes(r.kind)) throw new Error('JOURNAL_ROW_INVALID');
      if ((r.kind === 'task') !== !!r.task) throw new Error('ROW_TASK_KIND_MISMATCH');
    }
    for (const d of value.days) { if (d.legacyDayUuid) { pageExists(d.legacyDayUuid); if (pages.get(d.legacyDayUuid)?.journalDate !== d.date) throw new Error('LEGACY_DAY_MISMATCH'); }
      for (const id of d.legacyRoots) { const root = blocks.get(id); if (!root || root.parent !== d.legacyDayUuid || root.page !== d.legacyDayUuid) throw new Error('LEGACY_ROOT_MISMATCH'); }
    }
  }
  return freeze(value);
}
function validateSnapshot(value: { revision: number; snapshot: z.infer<typeof editorSnapshotSchema> }): void {
  if (value.revision !== value.snapshot.revision) throw new Error('SNAPSHOT_REVISION_MISMATCH');
  unique([...value.snapshot.pages, ...value.snapshot.blocks].map(n => n.uuid));
}
function unique(values: readonly string[]): void { if (new Set(values).size !== values.length) throw new Error('DUPLICATE_PROJECTION_VALUE'); }
function freeze<T>(value: T): T { if (value && typeof value === 'object' && !Object.isFrozen(value)) { for (const child of Object.values(value)) freeze(child); Object.freeze(value); } return value; }
