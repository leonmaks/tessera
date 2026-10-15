import { afterEach, expect, it, vi } from 'vitest';
import * as clientModule from '../../packages/graph-client/src/index.js';
import { createEditorClient } from '../../packages/graph-client/src/editor-client.js';
import { id } from '../support/project-journal-runtime.js';
import type { EditorSnapshot } from '../../packages/domain/src/index.js';

afterEach(() => vi.unstubAllGlobals());
const graphId = id(); const state: EditorSnapshot = { revision: 4, pages: [], blocks: [], canUndo: false, canRedo: false };
function frame(uuid: string, revision = 4) { return { protocolVersion: 1, graphId, revision, scope: { kind: 'event', uuid }, status: 'absent', snapshot: { ...state, revision } }; }
interface Context { begin(scope: unknown): number; accept(generation: number, raw: unknown): boolean; snapshot(): unknown; }
function context(publishSnapshot: (snapshot: EditorSnapshot) => void): Context {
  const factory = (clientModule as unknown as { createWorkspaceContext?: (options: { graphId: string; publishSnapshot: typeof publishSnapshot }) => Context }).createWorkspaceContext;
  if (!factory) throw new Error('WORKSPACE_CONTEXT_UNAVAILABLE: setup RED'); return factory({ graphId, publishSnapshot });
}

it('PR07 late previous scope and malformed foreign version unequal tuple cannot replace last good context', () => {
  const publish = vi.fn(); const owner = context(publish); const a = id(); const b = id();
  const first = owner.begin({ kind: 'event', uuid: a }); expect(owner.accept(first, frame(a))).toBe(true); const good = owner.snapshot();
  expect(Object.isFrozen(good)).toBe(true); const second = owner.begin({ kind: 'event', uuid: b });
  expect(owner.accept(first, frame(a, 5))).toBe(false); expect(owner.snapshot()).toBe(good);
  for (const malformed of [ { ...frame(b), graphId: id() }, { ...frame(b), protocolVersion: 2 }, { ...frame(b), revision: 5 }, frame(a) ]) {
    expect(() => owner.accept(second, malformed)).toThrow(); expect(owner.snapshot()).toBe(good);
  }
  expect(owner.accept(second, frame(b))).toBe(true); expect(owner.snapshot()).toEqual(frame(b));
  expect(publish).toHaveBeenCalledTimes(1); // Scope changes at equal R, graph does not republish.
  const third = owner.begin({ kind: 'event', uuid: a }); expect(owner.accept(third, frame(a, 3))).toBe(false);
  expect(owner.snapshot()).toEqual(frame(b));
});

it('PR07 new HTTP workspace command publishes once and equal replay never republishes canonical graph', async () => {
  const client = createEditorClient(); const api = client as unknown as { executeWorkspace?: (payload: unknown) => Promise<unknown> };
  if (!api.executeWorkspace) throw new Error('WORKSPACE_CLIENT_UNAVAILABLE: setup RED');
  const request = { kind: 'workspace.command', protocolVersion: 1, graphId, operationId: id(), expectedRevision: 3,
    command: { kind: 'event.project.remove', uuid: id(), projectUuid: id() } };
  const result = { protocolVersion: 1, graphId, operationId: request.operationId, revision: 4, outcome: 'applied', snapshot: state };
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => result })));
  const publish = vi.fn(); client.subscribe(publish); await api.executeWorkspace(request); const current = client.snapshot();
  await api.executeWorkspace(request); expect(client.snapshot()).toBe(current); expect(publish).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith('/local/editor', expect.objectContaining({ method: 'POST', body: JSON.stringify(request) }));
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ ...result, graphId: id(), revision: 5, snapshot: { ...state, revision: 5 } }) })));
  await expect(api.executeWorkspace(request)).rejects.toThrow(); expect(client.snapshot()).toBe(current);
});
