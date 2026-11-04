import { asUUID, parseTransactionInput, parseWorkspaceRequest, parseWorkspaceReply, planProjectJournal, projectJournalRegistry, stableJson, validWorkspaceDate } from '@tessera-ts/domain';
import type { EditorSnapshot, GraphValue, ProjectJournalEntity, ProjectJournalContext, WorkspaceRequest, WorkspaceReply, UUID } from '@tessera-ts/domain';
import type { GraphDatabase } from '@tessera-ts/graph-db';
import type { OutlinerService } from '@tessera-ts/outliner';
import { workspaceOrderBetween } from './workspace-order.js';

const r = projectJournalRegistry;
const attr = (id: UUID) => `:property/value/${id}`;
const receiptAttributes = { operation: ':workspace/receipt-operation', graph: ':workspace/receipt-graph', fingerprint: ':workspace/receipt-fingerprint', created: ':workspace/receipt-created' };
const one = (entity: ProjectJournalEntity, key: string): GraphValue | undefined => { const list = entity.attributes[key] ?? []; if (list.length > 1) throw new Error('CARDINALITY_VIOLATION'); return list[0]; };
const live = (entity: ProjectJournalEntity) => one(entity, ':outliner/deleted') !== true;
const equalTitle = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;
export function projectJournalKind(entity: ProjectJournalEntity): keyof Pick<typeof r, 'group' | 'initiative' | 'project' | 'note' | 'meeting' | 'task'> | undefined {
  const kinds = (['group', 'initiative', 'project', 'note', 'meeting', 'task'] as const).filter(k => entity.attributes[':entity/class']?.some(v => typeof v === 'object' && v.type === 'entity' && v.uuid === r[k]));
  if (kinds.length > 1) throw new Error('AMBIGUOUS_RESERVED_KIND'); return kinds[0];
}
export function createProjectJournalRuntime(ports: { graph: GraphDatabase; outliner: OutlinerService; uuid: { next(): string }; fingerprint(input: string): Promise<string>; snapshot(): Promise<EditorSnapshot>; setOperationId(id: string): void }) {
  let graphId: UUID | undefined; const noops = new Map<UUID, string>();
  const context = (entities: readonly ProjectJournalEntity[]): ProjectJournalContext => ({ revision: ports.graph.revision, entities, order: { between: workspaceOrderBetween }, titles: { equal: equalTitle } });
  const allocate = (source: readonly ProjectJournalEntity[], forbidden: readonly string[] = []) => {
    const used = new Set([...source.map(e => e.uuid), ...Object.values(r), ...forbidden]);
    for (let n = 0; n < 100; n++) { const value = asUUID(ports.uuid.next()); if (!used.has(value)) return value; }
    throw new Error('SYSTEM_UUID_ALLOCATION_FAILED');
  };
  return {
    async initialize(): Promise<UUID> {
      if (graphId) return graphId;
      const source = await ports.graph.scan(['*']); const identities = source.filter(e => (e.attributes[':workspace/identity-version']?.length ?? 0) > 0);
      if (identities.length > 1) throw new Error('WORKSPACE_IDENTITY_CONFLICT');
      if (identities.length) {
        const entity = identities[0]!;
        if (entity.attributes[':workspace/identity-version']?.length !== 1 || entity.attributes[':workspace/identity-version']?.[0] !== 1
          || entity.attributes[':outliner/kind']?.length || Object.values(r).includes(entity.uuid)) throw new Error('WORKSPACE_IDENTITY_INVALID');
        graphId = entity.uuid; return graphId;
      }
      const next = allocate(source); const operationId = allocate(source, [next]);
      await ports.graph.transact({ operationId, source: 'system', assertions: [{ kind: 'entity.create', uuid: next }, { kind: 'fact.set', entity: next, attribute: ':workspace/identity-version', value: 1 }] });
      graphId = next; return next;
    },
    identity(): UUID { if (!graphId) throw new Error('WORKSPACE_NOT_READY'); return graphId; },
    async execute(raw: unknown): Promise<WorkspaceReply> {
      const request = parseWorkspaceRequest(raw); if (request.graphId !== graphId) throw new Error('FOREIGN_GRAPH');
      const source = await ports.graph.scan(['*']); const digest = await ports.fingerprint(stableJson(request.command));
      if (!/^[a-f0-9]{64}$/.test(digest)) throw new Error('INVALID_OPERATION_FINGERPRINT');
      const receipt = source.filter(e => e.attributes[receiptAttributes.operation]?.includes(request.operationId));
      if (receipt.length > 1) throw new Error('OPERATION_RECEIPT_CONFLICT');
      if (receipt.length) {
        const item = receipt[0]!;
        if (one(item, receiptAttributes.graph) !== graphId || one(item, receiptAttributes.fingerprint) !== digest) throw new Error('OPERATION_CONFLICT');
        const text = one(item, receiptAttributes.created); if (typeof text !== 'string') throw new Error('OPERATION_RECEIPT_INVALID');
        const created: unknown = JSON.parse(text); if (!Array.isArray(created)) throw new Error('OPERATION_RECEIPT_INVALID');
        const reversed = created.map(value => asUUID(value)).some(id => {
          const e = source.find(v => v.uuid === id); return !e || !live(e) || !['page', 'block'].includes(String(one(e, ':outliner/kind')));
        });
        return reply(request, reversed ? 'reversed' : 'replayed');
      }
      const prior = noops.get(request.operationId);
      if (prior !== undefined) { if (prior !== digest) throw new Error('OPERATION_CONFLICT'); return reply(request, 'replayed'); }
      if (request.expectedRevision !== ports.graph.revision) throw new Error('STALE: граф изменился. Обновите данные перед повтором.');
      let command: unknown = { ...request.command, operationId: request.operationId };
      if (request.command.kind === 'event.project.add' || request.command.kind === 'event.project.remove') {
        const delta = request.command; const target = source.find(e => e.uuid === delta.projectUuid);
        if (!target || !live(target) || !['project', 'initiative'].includes(projectJournalKind(target) ?? '')) throw new Error('PROJECT_NOT_FOUND');
        const owner = source.find(e => e.uuid === delta.uuid); if (!owner) throw new Error('EVENT_NOT_FOUND');
        const links = (owner.attributes[attr(r.projects)] ?? []).map(value => { if (typeof value !== 'object' || value.type !== 'entity') throw new Error('TYPED_REFERENCE_REQUIRED'); return value.uuid; });
        const projects = delta.kind === 'event.project.add' ? [...new Set([...links, delta.projectUuid])] : links.filter(id => id !== delta.projectUuid);
        command = { kind: 'event.metadata', operationId: request.operationId, uuid: delta.uuid, projects };
      }
      const plan = planProjectJournal(command, context(source));
      if (plan.steps.length === 0 && plan.effects.length === 0 && plan.retainedEffects.length === 0) { noops.set(request.operationId, digest); return reply(request, 'applied'); }
      const owners = plan.steps.filter(step => {
        if (step.kind === 'page.create') return true;
        if (step.kind !== 'block.insert') return false; const position = step.input.position;
        return position.kind === 'last-child' && plan.steps.some(p => p.kind === 'page.create' && p.uuid === position.parent);
      }).map(step => step.uuid);
      const seeds = plan.steps.map(step => step.uuid); const receiptId = allocate(source, [...seeds, request.operationId]);
      const retainedEffects = [...plan.retainedEffects, { kind: 'entity.create' as const, uuid: receiptId },
        ...Object.entries({ [receiptAttributes.operation]: request.operationId, [receiptAttributes.graph]: graphId!, [receiptAttributes.fingerprint]: digest, [receiptAttributes.created]: JSON.stringify(owners) }).map(([attribute, value]) => ({ kind: 'fact.set' as const, entity: receiptId, attribute, value }))];
      ports.setOperationId(request.operationId);
      await (await ports.outliner.prepareComposition({ operationId: plan.operationId, steps: plan.steps, effects: plan.effects, retainedEffects })).commit();
      return reply(request, 'applied');
    },
    /** Called only on the owning queue, before a trusted structural transaction. */
    async validateTransaction(raw: unknown): Promise<void> {
      const input = parseTransactionInput(raw); const source = await ports.graph.scan(['*']);
      const candidate = new Map(source.map(e => [e.uuid, { uuid: e.uuid, attributes: Object.fromEntries(Object.entries(e.attributes).map(([key, values]) => [key, [...values]])) }]));
      for (const a of input.assertions) {
        if (a.kind === 'entity.create') { if (!a.uuid) throw new Error('ALLOCATED_UUID_REQUIRED'); if (candidate.has(a.uuid)) throw new Error('ENTITY_UUID_COLLISION'); candidate.set(a.uuid, { uuid: a.uuid, attributes: {} }); continue; }
        const entity = candidate.get(a.entity); if (!entity) throw new Error('ENTITY_NOT_FOUND'); const old = entity.attributes[a.attribute] ?? [];
        entity.attributes[a.attribute] = a.kind === 'fact.replace' ? [a.value] : a.kind === 'fact.retract' ? old.filter(v => stableJson(v) !== stableJson(a.value)) : old.some(v => stableJson(v) === stableJson(a.value)) ? old : [...old, a.value];
      }
      validate([...candidate.values()]);
    },
    kind: projectJournalKind
  };
  async function reply(request: WorkspaceRequest, outcome: WorkspaceReply['outcome']): Promise<WorkspaceReply> {
    const snapshot = await ports.snapshot(); const focus = 'uuid' in request.command && snapshot.pages.some(p => p.uuid === request.command.uuid) ? request.command.uuid : undefined;
    return parseWorkspaceReply({ protocolVersion: 1, graphId, operationId: request.operationId, revision: snapshot.revision, outcome, snapshot, ...(focus ? { focus } : {}) });
  }
  function validate(source: readonly ProjectJournalEntity[]): void {
    for (const entity of source) {
      if (!live(entity)) continue; const kind = projectJournalKind(entity); if (!kind) continue;
      if (kind === 'group' || kind === 'initiative' || kind === 'project') {
        const name = one(entity, ':outliner/content'); planProjectJournal({ kind: 'project.rename', operationId: entity.uuid, uuid: entity.uuid, name }, context(source));
      } else {
        planProjectJournal({ kind: 'event.metadata', operationId: entity.uuid, uuid: entity.uuid, recordingDate: one(entity, attr(r.recordingDate)) }, context(source));
        const storedTitle = one(entity, ':outliner/content'); if (typeof storedTitle !== 'string') throw new Error('EVENT_STORED_TITLE_INVALID');
        if (source.some(other => other.uuid !== entity.uuid && live(other) && one(other, ':outliner/kind') === 'page'
          && one(other, ':journal/date') === undefined && typeof one(other, ':outliner/content') === 'string'
          && equalTitle(String(one(other, ':outliner/content')), storedTitle))) throw new Error('PAGE_TITLE_COLLISION');
        for (const field of source.filter(e => live(e) && e.attributes[attr(r.fieldRole)]?.length && e.attributes[':outliner/page']?.some(v => typeof v === 'object' && v.type === 'entity' && v.uuid === entity.uuid))) {
          const role = one(field, attr(r.fieldRole)); if (role !== 'notes' && role !== 'minutes') throw new Error('EVENT_FIELD_ROLE_INVALID');
          if (one(field, ':outliner/content') !== (role === 'notes' ? 'Заметки' : 'Протокол')) throw new Error('EVENT_FIELD_LABEL_INVALID');
        }
        if (kind === 'task') {
          for (const facet of ['scheduled', 'deadline']) { const value = one(entity, `:task/${facet}`); if (value !== undefined && (typeof value !== 'string' || !validWorkspaceDate(value))) throw new Error('TASK_DATE_INVALID'); }
          const status = one(entity, ':task/status'); if (typeof status !== 'string' || !status.trim()) throw new Error('TASK_STATUS_INVALID');
          const repeat = one(entity, ':task/repeat'); if (repeat !== undefined && repeat !== 'daily') throw new Error('TASK_REPEAT_INVALID');
        }
      }
    }
  }
}
