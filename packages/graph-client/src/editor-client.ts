import { editorReplySchema, editorRequestSchema, parseWorkspaceRequest, parseWorkspaceReply, parseWorkspaceProjection, parseWorkspaceQuery, workspaceScope, stableJson } from '@tessera-ts/domain';
import type { EditorCommand, EditorReply, EditorSnapshot } from '@tessera-ts/domain';
export type { EditorCommand, EditorReply, EditorSnapshot } from '@tessera-ts/domain';

export function createEditorClient() {
  let state: EditorSnapshot = freeze({ revision: 0, pages: [], blocks: [], canUndo: false, canRedo: false });
  const listeners = new Set<() => void>();
  let tail: Promise<unknown> = Promise.resolve();
  let graphId: string | undefined;
  function serial<T>(action: () => Promise<T>) { const result = tail.then(action); tail = result.catch(() => undefined); return result; }
  function publish(snapshot: EditorSnapshot) {
    if (snapshot.revision > state.revision) { state = freeze(snapshot); for (const listener of listeners) listener(); }
  }
  async function transport(payload: unknown): Promise<unknown> {
    const response = await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const raw: unknown = await response.json();
    if (!response.ok) throw new Error(raw && typeof raw === 'object' && 'error' in raw ? String(raw.error) : 'Сервер недоступен');
    return raw;
  }
  async function workspaceQuery(name: string, input: unknown) {
    const query = parseWorkspaceQuery(name, input);
    if (query.name !== 'workspace.identity' && graphId !== undefined && graphId !== query.input.graphId) throw new Error('FOREIGN_GRAPH_REQUEST');
    const frame = parseWorkspaceProjection(await transport({ kind: 'query', name, input }));
    const expected = query.name === 'workspace.identity' ? graphId : query.input.graphId;
    if (expected !== undefined && frame.graphId !== expected) throw new Error('FOREIGN_GRAPH_REPLY');
    if (stableJson(frame.scope) !== stableJson(workspaceScope(query))) throw new Error('WORKSPACE_SCOPE_MISMATCH');
    graphId = frame.graphId; publish(frame.snapshot); return frame;
  }
  async function request(payload: unknown): Promise<EditorReply> {
    const response = await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const raw: unknown = await response.json();
    if (!response.ok) throw new Error(raw && typeof raw === 'object' && 'error' in raw ? String(raw.error) : 'Сервер недоступен');
    const reply = editorReplySchema.parse(raw);
    // Revisions are monotonic — one committed transaction advances exactly one step — so an equal
    // revision means "nothing changed". Publishing that anyway replaced the snapshot object on every
    // idle reload and re-rendered the whole page behind an open editing pass; absorb it silently.
    publish(reply.snapshot);
    return reply;
  }
  return {
    snapshot: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    reload: () => serial(() => request(null)),
    workspaceIdentity: () => serial(() => workspaceQuery('workspace.identity', {})),
    workspaceQuery: (name: string, input: unknown) => serial(() => workspaceQuery(name, input)),
    executeWorkspace: (raw: unknown) => serial(async () => {
      const payload = parseWorkspaceRequest(raw);
      if (graphId !== undefined && graphId !== payload.graphId) throw new Error('FOREIGN_GRAPH_REQUEST');
      const reply = parseWorkspaceReply(await transport(payload));
      if (reply.graphId !== payload.graphId || reply.operationId !== payload.operationId) throw new Error('WORKSPACE_REPLY_MISMATCH');
      graphId = reply.graphId; publish(reply.snapshot); return reply;
    }),
    execute: (command: EditorCommand) => serial(async () => {
      const payload = editorRequestSchema.parse({ operationId: crypto.randomUUID(), revision: state.revision, command });
      try { return await request(payload); }
      catch (error) { try { await request(null); } catch { /* retain last confirmed snapshot */ } throw error; }
    }),
    query: <T = unknown>(name: string, input: unknown) => serial(async () => {
      if (name.startsWith('workspace.')) return await workspaceQuery(name, input) as T;
      const response = await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'query', name, input }) });
      const raw: unknown = await response.json();
      if (!response.ok) throw new Error(raw && typeof raw === 'object' && 'error' in raw ? String(raw.error) : 'Сервер недоступен');
      return raw as T;
    })
  };
}
function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
