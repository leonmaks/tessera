import { expect, it } from 'vitest';
import * as domain from '../../packages/domain/src/index.js';
import { id, captureCommand } from '../support/project-journal-runtime.js';
import type { EditorSnapshot } from '../../packages/domain/src/index.js';

export interface WorkspaceParsers {
  parseWorkspaceRequest(raw: unknown): unknown;
  parseWorkspaceReply(raw: unknown): unknown;
  parseWorkspaceProjection(raw: unknown): unknown;
}
function api(): WorkspaceParsers {
  const value = domain as unknown as Partial<WorkspaceParsers>;
  if (!value.parseWorkspaceRequest || !value.parseWorkspaceReply || !value.parseWorkspaceProjection) throw new Error('WORKSPACE_PROTOCOL_UNAVAILABLE: setup RED');
  return value as WorkspaceParsers;
}
const snapshot: EditorSnapshot = { revision: 7, pages: [], blocks: [], canUndo: false, canRedo: false };

it('PR07 semantic envelope is strict immutable versioned and uses one operation identity', () => {
  const raw = { kind: 'workspace.command', protocolVersion: 1, graphId: id(), operationId: id(), expectedRevision: 7, command: captureCommand() };
  const parsed = api().parseWorkspaceRequest(raw); expect(parsed).toEqual(raw); expect(Object.isFrozen(parsed)).toBe(true);
  expect(Object.isFrozen((parsed as typeof raw).command)).toBe(true);
  for (const input of [
    { ...raw, protocolVersion: 2 }, { ...raw, graphId: 'path/to/graph' }, { ...raw, expectedRevision: Number.MAX_SAFE_INTEGER + 1 },
    { ...raw, command: { ...raw.command, operationId: id() } }, { ...raw, command: { ...raw.command, document: { type: 'doc', content: [] } } },
    { ...raw, command: { kind: 'datoms.apply', assertions: [] } }, { ...raw, command: { ...raw.command, order: 'manufactured' } },
    { ...raw, sql: 'DROP TABLE datoms' }
  ]) expect(() => api().parseWorkspaceRequest(input)).toThrow();
  const delta = { ...raw, command: { kind: 'event.project.remove', uuid: id(), projectUuid: id() } };
  expect(api().parseWorkspaceRequest(delta)).toEqual(delta);
});

it('PR07 replies require coherent canonical snapshot and valid graph operation revision focus', () => {
  const raw = { protocolVersion: 1, graphId: id(), operationId: id(), revision: 7, outcome: 'applied', snapshot };
  expect(api().parseWorkspaceReply(raw)).toEqual(raw);
  for (const input of [ { ...raw, revision: 8 }, { ...raw, outcome: 'maybe' }, { ...raw, operationId: 7 }, { ...raw, focus: id() },
    { ...raw, snapshot: { ...snapshot, revision: 6 } }, { ...raw, rawHandle: {} } ]) expect(() => api().parseWorkspaceReply(input)).toThrow();
});

it('PR07 projection schemas reject arbitrary scope UUID duplicate row and duplicate rich editable body', () => {
  const eventUuid = id(); const graphId = id(); const raw = { protocolVersion: 1, graphId, revision: 7,
    scope: { kind: 'journal', scope: { kind: 'all' }, from: '2031-03-19', to: '2031-03-19', kinds: ['note', 'meeting', 'task'], withoutProject: false, limit: 1000 },
    rows: [{ eventUuid, date: '2031-03-19', roles: ['Recorded'], kind: 'note', displayTitle: 'Заметка', projects: [] }],
    days: [{ date: '2031-03-19', legacyRoots: [] }], snapshot: { ...snapshot, pages: [{ uuid: eventUuid, kind: 'page', content: 'Заметка' }] } };
  expect(api().parseWorkspaceProjection(raw)).toEqual(raw);
  for (const input of [ { ...raw, scope: { kind: 'arbitrary' } }, { ...raw, revision: 6 },
    { ...raw, rows: [raw.rows[0], raw.rows[0]] }, { ...raw, rows: [{ ...raw.rows[0], eventUuid: 'not-uuid' }] },
    { ...raw, rows: [{ ...raw.rows[0], document: { type: 'doc', content: [] } }] },
    { ...raw, days: [{ date: '2031-02-29', legacyRoots: [] }] }
  ]) expect(() => api().parseWorkspaceProjection(input)).toThrow();
});
