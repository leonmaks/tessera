import { z } from 'zod';
import { asUUID, parseGraphValue, stableJson } from './transactions.js';
import type { GraphValue, TransactionAssertion } from './transactions.js';
import type { InsertPosition } from './commands.js';
import type { UUID } from './types.js';

const binding = (n: number) => asUUID(`22000000-0000-4000-8000-${n.toString().padStart(12, '0')}`);
export const projectJournalRegistry = Object.freeze({
  group: binding(1), initiative: binding(2), project: binding(3), note: binding(4), meeting: binding(5), task: binding(6),
  parent: binding(7), order: binding(8), displayTitle: binding(9), recordingDate: binding(10), localTime: binding(11),
  projects: binding(12), participants: binding(13), fieldRole: binding(14), description: binding(15),
});
const r = projectJournalRegistry;
const propertyAttribute = (uuid: UUID) => `:property/value/${uuid}`;
const reference = (uuid: UUID): GraphValue => ({ type: 'entity', uuid });
const uuid = z.uuid().transform(value => asUUID(value));
const name = z.string().trim().min(1).max(250);
const date = z.string().refine(validDate, 'INVALID_CALENDAR_DATE');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const projects = z.array(uuid);
const common = { operationId: uuid };
const placement = { parent: uuid.optional(), after: uuid.optional() };
const eventFields = { recordingDate: date, displayTitle: name.optional(), projects: projects.optional() };
const schema = z.discriminatedUnion('kind', [
  z.strictObject({ ...common, kind: z.literal('project.create'), uuid, name, nodeKind: z.enum(['group', 'initiative', 'project']), ...placement, description: z.string().optional() }),
  z.strictObject({ ...common, kind: z.literal('project.rename'), uuid, name }),
  z.strictObject({ ...common, kind: z.literal('project.move'), uuid, ...placement }),
  z.strictObject({ ...common, kind: z.literal('project.promote'), uuid }),
  z.strictObject({ ...common, kind: z.literal('event.create'), uuid, eventKind: z.enum(['note', 'meeting', 'task']), ...eventFields,
    localTime: time.optional(), participants: projects.optional(), notesRoot: uuid, body: uuid, minutesRoot: uuid.optional(), minutesBody: uuid.optional() }),
  z.strictObject({ ...common, kind: z.literal('event.rename'), uuid, displayTitle: name }),
  z.strictObject({ ...common, kind: z.literal('event.metadata'), uuid, recordingDate: date.optional(), localTime: time.nullable().optional(), projects: projects.optional(), participants: projects.optional() })
    .refine(value => (['recordingDate', 'localTime', 'projects', 'participants'] as const).some(key => value[key] !== undefined), 'EMPTY_METADATA_EDIT'),
  z.strictObject({ ...common, kind: z.literal('event.create-topic'), uuid, projectUuid: uuid, name, nodeKind: z.enum(['initiative', 'project']), ...placement }),
  z.strictObject({ ...common, kind: z.literal('event.promote'), uuid, to: z.enum(['meeting', 'task']), minutesRoot: uuid.optional(), minutesBody: uuid.optional() }),
  z.strictObject({ ...common, kind: z.literal('event.promote-block'), uuid, root: uuid, notesRoot: uuid, ...eventFields }),
  z.strictObject({ ...common, kind: z.literal('event.task-set'), uuid, status: z.string().trim().min(1).optional(), priority: z.string().trim().min(1).nullable().optional(),
    scheduled: date.nullable().optional(), deadline: date.nullable().optional(), repeat: z.literal('daily').nullable().optional() })
    .refine(value => (['status', 'priority', 'scheduled', 'deadline', 'repeat'] as const).some(key => value[key] !== undefined), 'EMPTY_TASK_EDIT'),
  z.strictObject({ ...common, kind: z.literal('event.task-cycle'), uuid, statuses: z.array(z.string().trim().min(1)).min(2).refine(values => new Set(values).size === values.length, 'DUPLICATE_TASK_STATUS') }),
  z.strictObject({ ...common, kind: z.literal('event.task-complete'), uuid }),
]);
export type ProjectJournalRequest = z.infer<typeof schema>;
export function parseProjectJournalRequest(raw: unknown): ProjectJournalRequest { return freeze(schema.parse(raw)); }
export interface ProjectJournalEntity { readonly uuid: UUID; readonly attributes: Readonly<Record<string, readonly GraphValue[]>>; }
export interface ProjectJournalContext {
  readonly revision: number;
  readonly entities: readonly ProjectJournalEntity[];
  readonly order: { between(left?: string, right?: string): string };
  readonly titles: { equal(left: string, right: string): boolean };
}
export type ProjectJournalStep =
  | { readonly kind: 'page.create' | 'page.rename'; readonly uuid: UUID; readonly content: string }
  | { readonly kind: 'block.insert'; readonly uuid: UUID; readonly input: { readonly content: string; readonly position: InsertPosition } }
  | { readonly kind: 'block.move'; readonly uuid: UUID; readonly position: InsertPosition };
export interface ProjectJournalPlan {
  readonly operationId: UUID;
  readonly baseRevision: number;
  readonly steps: readonly ProjectJournalStep[];
  readonly effects: readonly TransactionAssertion[];
  readonly retainedEffects: readonly TransactionAssertion[];
}
type NodeKind = 'group' | 'initiative' | 'project';
type EventKind = 'note' | 'meeting' | 'task';
type Kind = NodeKind | EventKind;
interface Project { readonly uuid: UUID; readonly kind: NodeKind; readonly parent?: UUID; readonly order: string; }
const kinds: readonly Kind[] = ['group', 'initiative', 'project', 'note', 'meeting', 'task'];
const propertyDefinitions = [
  [r.parent, 'Tessera Parent Project', 'node', 'one'], [r.order, 'Tessera Project Order', 'text', 'one'],
  [r.displayTitle, 'Tessera Event Title', 'text', 'one'], [r.recordingDate, 'Tessera Recording Date', 'date', 'one'],
  [r.localTime, 'Tessera Local Time', 'text', 'one'], [r.projects, 'Tessera Event Projects', 'node', 'many'],
  [r.participants, 'Tessera Meeting Participants', 'node', 'many'], [r.fieldRole, 'Tessera Field Role', 'text', 'one'],
  [r.description, 'Tessera Project Description', 'text', 'one'],
] as const;
const nodeProperties = [r.parent, r.order, r.description];
const eventProperties = [r.displayTitle, r.recordingDate, r.localTime, r.projects];
const classDefinitions = [
  [r.group, 'Tessera Project Group', nodeProperties], [r.initiative, 'Tessera Initiative', nodeProperties], [r.project, 'Tessera Project', nodeProperties],
  [r.note, 'Tessera Note', eventProperties], [r.meeting, 'Tessera Meeting', [...eventProperties, r.participants]], [r.task, 'Tessera Task', eventProperties],
] as const;

/** Trusted pure planning only. A serialized worker must recheck revision and commit. */
export function planProjectJournal(raw: unknown, context: ProjectJournalContext): ProjectJournalPlan {
  const request = parseProjectJournalRequest(raw);
  const planner = new Planner(context);
  planner.bootstrap();
  planner.execute(request);
  return freeze({ operationId: request.operationId, baseRevision: context.revision, steps: planner.steps, effects: planner.effects, retainedEffects: planner.retainedEffects });
}

class Planner {
  readonly steps: ProjectJournalStep[] = [];
  readonly effects: TransactionAssertion[] = [];
  readonly retainedEffects: TransactionAssertion[] = [];
  private readonly entities = new Map<UUID, ProjectJournalEntity>();
  private readonly claimed = new Set<UUID>();
  private readonly projects = new Map<UUID, Project>();
  constructor(private readonly context: ProjectJournalContext) {
    if (!Number.isSafeInteger(context.revision) || context.revision < 0 || !Array.isArray(context.entities) || typeof context.order?.between !== 'function'
      || typeof context.titles?.equal !== 'function') fail('INVALID_PLANNING_CONTEXT');
    for (const item of context.entities) {
      const id = asUUID(item.uuid); if (this.entities.has(id)) fail('DUPLICATE_CONTEXT_ENTITY');
      if (!item.attributes || typeof item.attributes !== 'object' || Array.isArray(item.attributes)) fail('INVALID_ENTITY_ATTRIBUTES');
      const attributes: Record<string, readonly GraphValue[]> = {};
      for (const [attribute, values] of Object.entries(item.attributes)) {
        if (!attribute || /\s/.test(attribute) || !Array.isArray(values)) fail('INVALID_ENTITY_ATTRIBUTES');
        attributes[attribute] = values.map(parseGraphValue);
      }
      this.entities.set(id, { uuid: id, attributes });
    }
    for (const entity of this.entities.values()) {
      if (!this.live(entity)) continue;
      const kind = this.kind(entity);
      if (kind === 'group' || kind === 'initiative' || kind === 'project') {
        this.page(entity.uuid); const parent = this.one(entity.uuid, propertyAttribute(r.parent));
        const token = this.one(entity.uuid, propertyAttribute(r.order));
        if (typeof token !== 'string' || !token) fail('PROJECT_ORDER_INVALID');
        this.projects.set(entity.uuid, { uuid: entity.uuid, kind, order: token, ...(parent === undefined ? {} : { parent: entityUUID(parent) }) });
      }
    }
    for (const project of this.projects.values()) {
      const seen = new Set<UUID>(); let cursor: Project | undefined = project;
      while (cursor) {
        if (seen.has(cursor.uuid)) fail('PROJECT_CYCLE'); seen.add(cursor.uuid);
        if (cursor.parent && !this.projects.has(cursor.parent)) fail('PROJECT_PARENT_NOT_FOUND');
        cursor = cursor.parent ? this.projects.get(cursor.parent) : undefined;
      }
    }
  }

  bootstrap(): void {
    for (const [id, title, type, cardinality] of propertyDefinitions) {
      const entity = this.entities.get(id);
      if (entity) {
        this.reserved(entity, 'property');
        this.exact(entity, ':property/name', title); this.exact(entity, ':property/type', type); this.exact(entity, ':property/cardinality', cardinality);
      } else {
        this.retainedEffects.push({ kind: 'entity.create', uuid: id });
        for (const [attribute, value] of [[':property/name', title], [':property/type', type], [':property/cardinality', cardinality]] as const) this.retainedEffects.push({ kind: 'fact.set', entity: id, attribute, value });
      }
    }
    for (const [id, title, properties] of classDefinitions) {
      const entity = this.entities.get(id);
      if (entity) {
        this.reserved(entity, 'class'); this.exact(entity, ':class/name', title);
        const existing = entity.attributes[':class/property'] ?? [];
        if ((entity.attributes[':class/parent'] ?? []).length || existing.some(value => !properties.some(property => same(reference(property), value)))) fail('RESERVED_SCHEMA_CONFLICT');
      } else this.retainedEffects.push({ kind: 'entity.create', uuid: id }, { kind: 'fact.set', entity: id, attribute: ':class/name', value: title });
      for (const property of properties) if (!(entity?.attributes[':class/property'] ?? []).some(value => same(value, reference(property)))) this.retainedEffects.push({ kind: 'fact.set', entity: id, attribute: ':class/property', value: reference(property) });
    }
  }
  private reserved(entity: ProjectJournalEntity, kind: 'property' | 'class'): void {
    const opposite = kind === 'class' ? ':property/' : ':class/';
    if (entity.attributes[':outliner/kind']?.length || this.one(entity.uuid, ':outliner/deleted') === true
      || Object.keys(entity.attributes).some(key => key.startsWith(opposite) && !key.startsWith(':property/value/'))) fail('RESERVED_SCHEMA_CONFLICT');
  }
  private exact(entity: ProjectJournalEntity, attribute: string, value: GraphValue): void {
    const values = entity.attributes[attribute]; if (!values || values.length !== 1 || !same(values[0]!, value)) fail('RESERVED_SCHEMA_CONFLICT');
  }
  private one(id: UUID, attribute: string): GraphValue | undefined {
    const values = this.entities.get(id)?.attributes[attribute] ?? [];
    if (values.length > 1) fail('CARDINALITY_VIOLATION'); return values[0];
  }
  private live(entity: ProjectJournalEntity): boolean { return this.one(entity.uuid, ':outliner/deleted') !== true; }
  private kind(entity: ProjectJournalEntity): Kind | undefined {
    const matches = kinds.filter(kind => (entity.attributes[':entity/class'] ?? []).some(value => same(value, reference(r[kind]))));
    if (matches.length > 1) fail('AMBIGUOUS_RESERVED_KIND'); return matches[0];
  }
  private page(id: UUID): ProjectJournalEntity {
    const entity = this.entities.get(id);
    if (!entity || !this.live(entity) || this.one(id, ':outliner/kind') !== 'page' || this.one(id, ':journal/date') !== undefined) fail('ORDINARY_PAGE_REQUIRED');
    return entity;
  }
  private project(id: UUID): Project {
    const project = this.projects.get(id); if (!project) fail('PROJECT_NOT_FOUND'); return project;
  }
  private event(id: UUID): EventKind {
    const entity = this.page(id); const kind = this.kind(entity);
    if (kind !== 'note' && kind !== 'meeting' && kind !== 'task') fail('EVENT_NOT_FOUND');
    const recordingDate = this.one(id, propertyAttribute(r.recordingDate)); const title = this.one(id, propertyAttribute(r.displayTitle));
    if (typeof recordingDate !== 'string' || !validDate(recordingDate) || typeof title !== 'string' || !title.trim() || title.length > 250) fail('EVENT_FIELDS_INVALID');
    const localTime = this.one(id, propertyAttribute(r.localTime)); if (localTime !== undefined) time.parse(localTime);
    this.targets(this.entityRefs(id, r.projects));
    const participants = this.entityRefs(id, r.participants); this.people(participants, kind);
    this.field(id, 'notes'); if (kind === 'meeting') this.field(id, 'minutes');
    return kind;
  }
  private field(owner: UUID, role: 'notes' | 'minutes'): UUID {
    const roots = [...this.entities.values()].filter(entity => this.live(entity) && this.one(entity.uuid, ':outliner/kind') === 'block'
      && same(this.one(entity.uuid, ':outliner/page'), reference(owner)) && same(this.one(entity.uuid, ':outliner/parent'), reference(owner))
      && this.one(entity.uuid, propertyAttribute(r.fieldRole)) === role);
    if (roots.length !== 1) fail('EVENT_FIELD_ROOT_INVALID'); return roots[0]!.uuid;
  }
  private entityRefs(id: UUID, property: UUID): UUID[] { return unique((this.entities.get(id)?.attributes[propertyAttribute(property)] ?? []).map(entityUUID)); }
  private targets(values: readonly UUID[]): UUID[] {
    for (const id of values) if (this.project(id).kind === 'group') fail('PROJECT_TARGET_INVALID'); return unique(values);
  }
  private people(values: readonly UUID[], kind: EventKind): UUID[] {
    if (kind !== 'meeting' && values.length) fail('PARTICIPANTS_REQUIRE_MEETING'); for (const id of values) this.page(id); return unique(values);
  }
  private seed(...ids: UUID[]): void {
    for (const id of ids) { if (this.entities.has(id) || this.claimed.has(id) || Object.values(r).includes(id)) fail('ENTITY_UUID_COLLISION'); this.claimed.add(id); }
  }
  private set(id: UUID, attribute: string, desired: readonly GraphValue[]): void {
    const previous = this.entities.get(id)?.attributes[attribute] ?? [];
    const values = [...new Map(desired.map(value => [stableJson(value), value])).values()].sort((a, b) => compare(stableJson(a), stableJson(b)));
    for (const value of previous) if (!values.some(item => same(item, value))) this.effects.push({ kind: 'fact.retract', entity: id, attribute, value });
    for (const value of values) if (!previous.some(item => same(item, value))) this.effects.push({ kind: 'fact.set', entity: id, attribute, value });
  }
  private property(id: UUID, property: UUID, value: GraphValue | undefined): void { this.set(id, propertyAttribute(property), value === undefined ? [] : [value]); }
  private titleAvailable(title: string, except?: UUID): boolean {
    return ![...this.entities.values()].some(entity => entity.uuid !== except && this.live(entity) && this.one(entity.uuid, ':outliner/kind') === 'page'
      && this.one(entity.uuid, ':journal/date') === undefined && typeof this.one(entity.uuid, ':outliner/content') === 'string'
      && this.sameTitle(String(this.one(entity.uuid, ':outliner/content')), title));
  }
  private sameTitle(left: string, right: string): boolean {
    const equal = this.context.titles.equal(left, right);
    if (typeof equal !== 'boolean') fail('INVALID_TITLE_COMPARISON');
    return equal;
  }
  private eventTitle(title: string, except?: UUID): string {
    let candidate = title; let suffix = 2;
    while (!this.titleAvailable(candidate, except)) candidate = `${title} (${suffix++})`;
    if (candidate.length > 300) fail('PAGE_TITLE_TOO_LONG'); return candidate;
  }
  private placement(id: UUID, parent?: UUID, after?: UUID): string {
    if (parent) {
      let cursor: Project | undefined = this.project(parent);
      while (cursor) { if (cursor.uuid === id) fail('PROJECT_CYCLE'); cursor = cursor.parent ? this.projects.get(cursor.parent) : undefined; }
    }
    if (after === id) fail('PROJECT_POSITION_INVALID');
    const siblings = [...this.projects.values()].filter(node => node.uuid !== id && node.parent === parent).sort((a, b) => compare(a.order, b.order) || compare(a.uuid, b.uuid));
    if (new Set(siblings.map(node => node.order)).size !== siblings.length) fail('PROJECT_ORDER_INVALID');
    const index = after ? siblings.findIndex(node => node.uuid === after) + 1 : siblings.length;
    if (after && index === 0) fail('PROJECT_POSITION_INVALID');
    const left = siblings[index - 1]?.order; const right = siblings[index]?.order;
    const existing = this.projects.get(id);
    if (existing && existing.parent === parent && (left === undefined || compare(existing.order, left) > 0) && (right === undefined || compare(existing.order, right) < 0)) return existing.order;
    const token = this.context.order.between(left, right);
    if (typeof token !== 'string' || !token || (left !== undefined && compare(token, left) <= 0) || (right !== undefined && compare(token, right) >= 0)) fail('PROJECT_ORDER_ALLOCATION_INVALID');
    return token;
  }
  private createProject(id: UUID, title: string, kind: NodeKind, parent?: UUID, after?: UUID, description?: string): void {
    this.seed(id); if (!this.titleAvailable(title)) fail('PAGE_TITLE_COLLISION');
    const token = this.placement(id, parent, after);
    this.steps.push({ kind: 'page.create', uuid: id, content: title }); this.set(id, ':entity/class', [reference(r[kind])]);
    this.property(id, r.parent, parent ? reference(parent) : undefined); this.property(id, r.order, token);
    if (description !== undefined) this.property(id, r.description, description);
  }
  private insert(id: UUID, parent: UUID, content: string): void { this.steps.push({ kind: 'block.insert', uuid: id, input: { content, position: { kind: 'last-child', parent } } }); }
  private fieldCreation(owner: UUID, root: UUID, body: UUID | undefined, role: 'notes' | 'minutes'): void {
    this.insert(root, owner, role === 'notes' ? 'Заметки' : 'Протокол'); this.property(root, r.fieldRole, role); if (body) this.insert(body, root, '');
  }
  private createEvent(id: UUID, kind: EventKind, recordingDate: string, displayTitle?: string, targets: readonly UUID[] = []): void {
    const title = displayTitle ?? { note: 'Заметка', meeting: 'Встреча', task: 'Задача' }[kind];
    this.steps.push({ kind: 'page.create', uuid: id, content: this.eventTitle(title) }); this.set(id, ':entity/class', [reference(r[kind])]);
    this.property(id, r.displayTitle, title); this.property(id, r.recordingDate, recordingDate); this.set(id, propertyAttribute(r.projects), this.targets(targets).map(reference));
    if (kind === 'task') this.set(id, ':task/status', ['Todo']);
  }
  private subtype(id: UUID, from: Kind, to: Kind): void {
    const existing = this.entities.get(id)?.attributes[':entity/class'] ?? [];
    this.set(id, ':entity/class', [...existing.filter(value => !same(value, reference(r[from]))), reference(r[to])]);
  }
  execute(command: ProjectJournalRequest): void {
    switch (command.kind) {
      case 'project.create': this.createProject(command.uuid, command.name, command.nodeKind, command.parent, command.after, command.description); break;
      case 'project.rename': {
        this.project(command.uuid); if (!this.titleAvailable(command.name, command.uuid)) fail('PAGE_TITLE_COLLISION');
        if (this.one(command.uuid, ':outliner/content') !== command.name) this.steps.push({ kind: 'page.rename', uuid: command.uuid, content: command.name }); break;
      }
      case 'project.move': {
        this.project(command.uuid); const token = this.placement(command.uuid, command.parent, command.after);
        this.property(command.uuid, r.parent, command.parent ? reference(command.parent) : undefined); this.property(command.uuid, r.order, token); break;
      }
      case 'project.promote': if (this.project(command.uuid).kind !== 'initiative') fail('UNSUPPORTED_PROJECT_PROMOTION'); this.subtype(command.uuid, 'initiative', 'project'); break;
      case 'event.create': {
        if (command.eventKind === 'meeting') {
          if (!command.minutesRoot || !command.minutesBody) fail('MEETING_SEEDS_REQUIRED');
        } else if (command.minutesRoot || command.minutesBody || command.participants !== undefined) fail('UNEXPECTED_MEETING_FIELDS');
        this.seed(command.uuid, command.notesRoot, command.body, ...(command.minutesRoot ? [command.minutesRoot] : []), ...(command.minutesBody ? [command.minutesBody] : []));
        this.createEvent(command.uuid, command.eventKind, command.recordingDate, command.displayTitle, command.projects);
        this.fieldCreation(command.uuid, command.notesRoot, command.body, 'notes');
        if (command.eventKind === 'meeting') {
          this.fieldCreation(command.uuid, command.minutesRoot!, command.minutesBody!, 'minutes');
          this.set(command.uuid, propertyAttribute(r.participants), this.people(command.participants ?? [], 'meeting').map(reference));
        }
        if (command.localTime !== undefined) this.property(command.uuid, r.localTime, command.localTime); break;
      }
      case 'event.rename': {
        this.event(command.uuid);
        if (this.one(command.uuid, propertyAttribute(r.displayTitle)) !== command.displayTitle) {
          this.steps.push({ kind: 'page.rename', uuid: command.uuid, content: this.eventTitle(command.displayTitle, command.uuid) });
          this.property(command.uuid, r.displayTitle, command.displayTitle);
        } break;
      }
      case 'event.metadata': {
        const kind = this.event(command.uuid);
        if (command.recordingDate !== undefined) this.property(command.uuid, r.recordingDate, command.recordingDate);
        if (command.localTime !== undefined) this.property(command.uuid, r.localTime, command.localTime ?? undefined);
        if (command.projects !== undefined) this.set(command.uuid, propertyAttribute(r.projects), this.targets(command.projects).map(reference));
        if (command.participants !== undefined) {
          if (kind !== 'meeting') fail('PARTICIPANTS_REQUIRE_MEETING');
          this.set(command.uuid, propertyAttribute(r.participants), this.people(command.participants, kind).map(reference));
        } break;
      }
      case 'event.create-topic': {
        this.event(command.uuid); this.createProject(command.projectUuid, command.name, command.nodeKind, command.parent, command.after);
        this.set(command.uuid, propertyAttribute(r.projects), [...this.entityRefs(command.uuid, r.projects), command.projectUuid].map(reference)); break;
      }
      case 'event.promote': {
        if (this.event(command.uuid) !== 'note') fail('UNSUPPORTED_EVENT_PROMOTION');
        if (command.to === 'meeting') {
          if (!command.minutesRoot || !command.minutesBody) fail('MEETING_SEEDS_REQUIRED');
          this.seed(command.minutesRoot, command.minutesBody); this.fieldCreation(command.uuid, command.minutesRoot, command.minutesBody, 'minutes');
        } else {
          if (command.minutesRoot || command.minutesBody) fail('UNEXPECTED_MEETING_FIELDS'); this.set(command.uuid, ':task/status', ['Todo']);
        }
        this.subtype(command.uuid, 'note', command.to); break;
      }
      case 'event.promote-block': {
        const block = this.entities.get(command.root);
        if (!block || !this.live(block) || this.one(block.uuid, ':outliner/kind') !== 'block' || this.one(block.uuid, propertyAttribute(r.fieldRole)) !== undefined) fail('LEGACY_BLOCK_REQUIRED');
        this.seed(command.uuid, command.notesRoot); this.createEvent(command.uuid, 'note', command.recordingDate, command.displayTitle, command.projects);
        this.fieldCreation(command.uuid, command.notesRoot, undefined, 'notes'); this.steps.push({ kind: 'block.move', uuid: command.root, position: { kind: 'last-child', parent: command.notesRoot } }); break;
      }
      case 'event.task-set': {
        this.task(command.uuid);
        for (const facet of ['status', 'priority', 'scheduled', 'deadline', 'repeat'] as const) {
          const value = command[facet]; if (value !== undefined) this.set(command.uuid, `:task/${facet}`, value === null ? [] : [value]);
        } break;
      }
      case 'event.task-cycle': {
        this.task(command.uuid); const status = this.status(command.uuid); const index = command.statuses.indexOf(status);
        if (index < 0) fail('TASK_STATUS_NOT_CONFIGURED'); this.set(command.uuid, ':task/status', [command.statuses[(index + 1) % command.statuses.length]!]); break;
      }
      case 'event.task-complete': {
        this.task(command.uuid); this.status(command.uuid); const repeat = this.one(command.uuid, ':task/repeat');
        if (repeat === 'daily') {
          const scheduled = this.one(command.uuid, ':task/scheduled'); if (typeof scheduled !== 'string' || !validDate(scheduled)) fail('TASK_SCHEDULE_REQUIRED');
          this.set(command.uuid, ':task/status', ['Todo']); this.set(command.uuid, ':task/scheduled', [nextDate(scheduled)]);
        } else { if (repeat !== undefined) fail('TASK_REPEAT_INVALID'); this.set(command.uuid, ':task/status', ['Done']); }
        break;
      }
    }
  }
  private task(id: UUID): void { if (this.event(id) !== 'task') fail('TASK_EVENT_REQUIRED'); }
  private status(id: UUID): string { const value = this.one(id, ':task/status'); if (typeof value !== 'string' || !value.trim()) fail('TASK_STATUS_NOT_FOUND'); return value; }
}

function fail(code: string): never { throw new Error(code); }
function entityUUID(value: GraphValue): UUID { if (typeof value !== 'object' || value.type !== 'entity') fail('TYPED_REFERENCE_REQUIRED'); return value.uuid; }
function unique(values: readonly UUID[]): UUID[] { return [...new Set(values)].sort(compare); }
function compare(a: string, b: string): number { return a < b ? -1 : a > b ? 1 : 0; }
function same(a: GraphValue | undefined, b: GraphValue | undefined): boolean { return a === undefined || b === undefined ? a === b : stableJson(a) === stableJson(b); }
function daysInMonth(year: number, month: number): number { return month === 2 ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31; }
function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  return year! >= 1 && month! >= 1 && month! <= 12 && day! >= 1 && day! <= daysInMonth(year!, month!);
}
function nextDate(value: string): string {
  let [year, month, day] = value.split('-').map(Number) as [number, number, number];
  if (++day > daysInMonth(year, month)) { day = 1; if (++month > 12) { month = 1; year++; } }
  const result = `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
  if (!validDate(result)) fail('TASK_SCHEDULE_OUT_OF_RANGE'); return result;
}
function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) { for (const child of Object.values(value)) freeze(child); Object.freeze(value); } return value;
}
