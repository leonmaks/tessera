import { parseWorkspaceRequest } from '@tessera-ts/domain';
import type { WorkspaceRequest } from '@tessera-ts/domain';
import type { SessionPayload } from './session.js';

const bytes = (raw: unknown) => new TextEncoder().encode(JSON.stringify(raw)).length;
function validatedOperations(raw: unknown): WorkspaceRequest[] {
  if (!Array.isArray(raw) || raw.length > 32) throw new Error('PENDING_OPERATION_LIMIT');
  return raw.map(operation => { if (bytes(operation) > 64 * 1024) throw new Error('PENDING_METADATA_LIMIT'); return parseWorkspaceRequest(operation); });
}
export function decodeWorkspaceOperations(raw: unknown, draftIds: readonly string[]) {
  try { const operations = validatedOperations(raw); Object.freeze(operations); return { pendingWorkspaceOperations: operations }; }
  catch { const operations: WorkspaceRequest[] = []; Object.freeze(operations); return { pendingWorkspaceOperations: operations, recoveryDraftUuids: [...new Set(draftIds)] }; }
}
function bodies(operation: WorkspaceRequest): string[] {
  const c = operation.command;
  return c.kind === 'event.create' ? [c.body, ...(c.minutesBody ? [c.minutesBody] : [])] : [];
}
export interface CaptureRestoreContext { graphId: string; outcomes?: Readonly<Record<string, 'applied' | 'replayed' | 'reversed'>>; }
/** Recovery markers refer to the one existing draft; they contain no document copy. */
export function restoreWorkspaceDrafts(payload: SessionPayload, live: { pages: ReadonlySet<string>; blocks: ReadonlySet<string> }, context?: CaptureRestoreContext): { drafts: SessionPayload['drafts']; recoveryDraftUuids?: string[]; allowedFocus: ReadonlySet<string> } {
  const recovery = new Set(payload.recoveryDraftUuids ?? []); let pending: readonly WorkspaceRequest[] | undefined;
  if (payload.pendingWorkspaceOperations !== undefined) {
    try { pending = validatedOperations(payload.pendingWorkspaceOperations); }
    catch { pending = []; payload.drafts.forEach(draft => recovery.add(draft.uuid)); }
  }
  const allowed = new Set<string>();
  if (pending) {
    for (const operation of pending) {
      if (!context || operation.graphId !== context.graphId || context.outcomes?.[operation.operationId] === 'reversed') {
        const targets = bodies(operation);
        for (const draft of payload.drafts) if (targets.length === 0 || targets.includes(draft.uuid)) recovery.add(draft.uuid);
      } else for (const body of bodies(operation)) {
        if (context.outcomes?.[operation.operationId] && !live.blocks.has(body)) recovery.add(body);
        else allowed.add(body);
      }
    }
    for (const draft of payload.drafts) if (!live.blocks.has(draft.uuid) && !allowed.has(draft.uuid)) recovery.add(draft.uuid);
  }
  const drafts = payload.drafts.filter(draft => live.blocks.has(draft.uuid) || allowed.has(draft.uuid) || recovery.has(draft.uuid)).map(draft => ({ ...draft }));
  const kept = new Set(drafts.map(d => d.uuid));
  const markers = [...recovery].filter(id => kept.has(id));
  const allowedFocus = new Set([...live.blocks, ...allowed].filter(id => !recovery.has(id)));
  return { drafts, allowedFocus, ...(markers.length || payload.recoveryDraftUuids !== undefined ? { recoveryDraftUuids: markers } : {}) };
}
export function acknowledgeWorkspaceOperation(payload: SessionPayload, operationId: string): SessionPayload {
  if (payload.pendingWorkspaceOperations === undefined) return { ...payload };
  const operations = payload.pendingWorkspaceOperations.filter(operation =>
    !operation || typeof operation !== 'object' || !('operationId' in operation) || operation.operationId !== operationId);
  Object.freeze(operations); return { ...payload, pendingWorkspaceOperations: operations };
}
export function persistSession(payload: SessionPayload, port: { write(key: string, value: string): void }): { ok: boolean; payload: SessionPayload; error?: string } {
  try {
    if (payload.pendingWorkspaceOperations !== undefined) validatedOperations(payload.pendingWorkspaceOperations);
    const encoded = JSON.stringify(payload); port.write('tessera.session.v1', encoded); return { ok: true, payload };
  } catch (error) { return { ok: false, payload, error: error instanceof Error ? error.message : String(error) }; }
}
