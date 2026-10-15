import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import { z } from 'zod';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import type { GraphDatabase } from '../../packages/graph-db/src/index.js';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import * as worker from '../../packages/graph-worker/src/index.js';
import { editorSnapshotSchema, plainTextToDocument, projectJournalRegistry, planProjectJournal, asUUID } from '../../packages/domain/src/index.js';
import { createOutliner } from '../../packages/outliner/src/index.js';
import type { EditorSnapshot } from '../../packages/domain/src/index.js';

export type Runtime = ReturnType<typeof createEditorRuntime>;
export const id = randomUUID;
export const date = '2031-03-19';
export const pathFor = () => join(mkdtempSync(join(tmpdir(), 'tessera-shared-journal-')), 'graph.sqlite');
export const property = (uuid: string) => `:property/value/${uuid}`;
export const bindings = projectJournalRegistry;
export function record(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Expected object');
  return raw as Record<string, unknown>;
}
export function rows(raw: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) throw new Error('Expected rows');
  return raw.map(record);
}
export function snapshot(raw: unknown): EditorSnapshot { return editorSnapshotSchema.parse(record(raw).snapshot); }
export async function identity(runtime: Runtime) {
  const raw = record(await runtime.query('workspace.identity', {}));
  expect(raw.protocolVersion).toBe(1);
  const graphId = z.uuid().parse(raw.graphId);
  const state = snapshot(raw);
  expect(raw.revision).toBe(state.revision);
  return { graphId, revision: state.revision, snapshot: state, raw };
}
export async function envelope(runtime: Runtime, command: Record<string, unknown>, operationId = id(), expectedRevision?: number) {
  const info = await identity(runtime);
  return { kind: 'workspace.command', protocolVersion: 1, graphId: info.graphId, operationId,
    expectedRevision: expectedRevision ?? info.revision, command };
}
export async function run(runtime: Runtime, command: Record<string, unknown>, operationId = id(), expectedRevision?: number) {
  const request = await envelope(runtime, command, operationId, expectedRevision);
  const reply = record(await runtime.execute(request));
  expect(reply.graphId).toBe(request.graphId); expect(reply.operationId).toBe(operationId);
  expect(reply.revision).toBe(snapshot(reply).revision);
  return reply;
}
export async function legacy(runtime: Runtime, command: Record<string, unknown>) {
  return runtime.execute({ operationId: id(), revision: (await runtime.read()).revision, command });
}
export async function project(runtime: Runtime, name: string, nodeKind: 'project' | 'initiative' | 'group' = 'project', parent?: string) {
  const uuid = id(); await run(runtime, { kind: 'project.create', uuid, name, nodeKind, ...(parent ? { parent } : {}) }); return uuid;
}
export function captureCommand(eventKind: 'note' | 'meeting' | 'task' = 'note', projects: readonly string[] = [], extra: Record<string, unknown> = {}) {
  return { kind: 'event.create', uuid: id(), eventKind, recordingDate: date, notesRoot: id(), body: id(), projects: [...projects],
    ...(eventKind === 'meeting' ? { minutesRoot: id(), minutesBody: id() } : {}), ...extra };
}
export async function capture(runtime: Runtime, eventKind: 'note' | 'meeting' | 'task' = 'note', projects: readonly string[] = [], extra: Record<string, unknown> = {}) {
  const command = captureCommand(eventKind, projects, extra); const reply = await run(runtime, command); return { ...command, reply };
}
export async function journal(runtime: Runtime, scope: Record<string, unknown> = { kind: 'all' }, extra: Record<string, unknown> = {}) {
  const { graphId } = await identity(runtime);
  return record(await runtime.query('workspace.journal', { graphId, scope, from: date, to: date, ...extra }));
}
export async function event(runtime: Runtime, uuid: string) {
  const { graphId } = await identity(runtime);
  return record(await runtime.query('workspace.event', { graphId, uuid }));
}
export async function seedIdentity(path: string, graphId = id()) {
  // Isolated GIVEN fixture: close storage before the runtime owns this file.
  const graph = createGraphDatabase({ path, uuid: { next: id }, clock: { now: () => 1 } });
  try { await graph.transact({ operationId: id(), source: 'editor', assertions: [
    { kind: 'entity.create', uuid: graphId },
    { kind: 'fact.set', entity: graphId, attribute: ':workspace/identity-version', value: 1 }
  ] }); } finally { await graph.close(); }
  return graphId;
}
export function injectedOwner(graph: GraphDatabase): Runtime {
  const factory = (worker as unknown as { createPortableEditorRuntime?: (ports: {
    graph: GraphDatabase; uuid: { next(): string }; fingerprint(input: string): Promise<string>;
  }) => Runtime }).createPortableEditorRuntime;
  if (typeof factory !== 'function') throw new Error('PORTABLE_OWNER_CAPABILITY_UNAVAILABLE: setup, not behavioral RED');
  return factory({ graph, uuid: { next: id }, fingerprint: async input => createHash('sha256').update(input).digest('hex') });
}
export async function seedFeature(path: string) {
  const graphId = await seedIdentity(path);
  const graph = createGraphDatabase({ path, uuid: { next: id }, clock: { now: () => 1 } });
  const outliner = createOutliner({ graph, uuid: { next: id } });
  const command = captureCommand('meeting');
  try {
    const plan = planProjectJournal({ ...command, operationId: id() }, { revision: graph.revision, entities: await graph.scan(['*']),
      order: { between: () => '500000000000' }, titles: { equal: (a, b) => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0 } });
    const { baseRevision, ...composition } = plan; expect(baseRevision).toBe(graph.revision);
    await (await outliner.prepareComposition(composition)).commit();
    await outliner.updateBlock(asUUID(command.body), 'Сохранённые заметки');
  } finally { await graph.close(); }
  return { ...command, graphId };
}
export const doc = plainTextToDocument;
