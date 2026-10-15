import { expect, it } from 'vitest';
import * as session from '../../apps/web/src/session.js';
import type { SessionPayload } from '../../apps/web/src/session.js';
import { captureCommand, doc, id, record } from '../support/project-journal-runtime.js';

export const pending = (graphId = id()) => ({ kind: 'workspace.command', protocolVersion: 1, graphId, operationId: id(), expectedRevision: 1, command: captureCommand() });
export const payload = (): SessionPayload => ({ version: 1, pageId: null, collapsed: [], selected: [], maxBlock: null, scrollY: 12, focus: null, drafts: [] });
interface Extra { pendingWorkspaceOperations?: unknown[]; recoveryDraftUuids?: string[]; }
const filter = session.filterSession as (input: SessionPayload & Extra, live: { pages: ReadonlySet<string>; blocks: ReadonlySet<string> }, context?: { graphId: string; outcomes?: Record<string, 'reversed' | 'replayed'> }) => SessionPayload & Extra;
interface Ports {
  acknowledgeWorkspaceOperation(payload: SessionPayload & Extra, operationId: string): SessionPayload & Extra;
  persistSession(payload: SessionPayload & Extra, port: { write(key: string, value: string): void }): { ok: boolean; payload: SessionPayload & Extra; error?: string };
}
function ports(): Ports {
  const api = session as unknown as Partial<Ports>; if (!api.acknowledgeWorkspaceOperation || !api.persistSession) throw new Error('CAPTURE_PORTS_UNAVAILABLE: setup RED');
  return api as Ports;
}

it('PR12 session v1 carries bounded metadata and one latest document with immutable decoded intents', () => {
  const intent = pending(); const input = { ...payload(), pendingWorkspaceOperations: [intent], drafts: [{ uuid: intent.command.body, document: doc('Единственная последняя версия') }] };
  const encoded = session.encodeSession(input); const decoded = session.decodeSession(JSON.parse(encoded));
  expect(decoded).toEqual(input); expect((encoded.match(/Единственная последняя версия/g) ?? [])).toHaveLength(1);
  expect(Object.isFrozen(record(decoded).pendingWorkspaceOperations)).toBe(true);
  expect(JSON.stringify(intent)).not.toContain('document'); expect(session.decodeSession(payload())).toEqual(payload());
});

it('PR04 foreign reversed and malformed pending intent retain copyable drafts without granting live target focus or flush', () => {
  const intent = pending(); const graphId = id(); const body = intent.command.body; const base = { ...payload(), pendingWorkspaceOperations: [intent], focus: { uuid: body, offset: 4 }, drafts: [{ uuid: body, document: doc('Восстановить') }] };
  const live = { pages: new Set<string>(), blocks: new Set([body]) };
  const foreign = filter(base, live, { graphId }); expect(foreign.drafts).toEqual(base.drafts); expect(foreign.focus).toBeNull(); expect(foreign.recoveryDraftUuids).toEqual([body]);
  const reversed = filter(base, live, { graphId: intent.graphId, outcomes: { [intent.operationId]: 'reversed' } });
  expect(reversed.drafts).toEqual(base.drafts); expect(reversed.focus).toBeNull(); expect(reversed.recoveryDraftUuids).toEqual([body]);
  const malformed = session.decodeSession({ ...base, pendingWorkspaceOperations: [{ ...intent, command: { kind: 'raw.write', sql: 'DROP TABLE' } }] });
  expect(malformed).not.toBeNull(); expect(malformed!.drafts).toEqual(base.drafts);
  const recovered = filter(malformed!, live, { graphId: intent.graphId }); expect(recovered.recoveryDraftUuids).toEqual([body]); expect(recovered.focus).toBeNull();
  expect(JSON.stringify(recovered).match(/Восстановить/g)).toHaveLength(1);
});

it('PR12 valid unknown body survives restored creation but absent pending preserves legacy deleted-draft filtering', () => {
  const intent = pending(); const input = { ...payload(), pendingWorkspaceOperations: [intent], focus: { uuid: intent.command.body, offset: 0 }, drafts: [{ uuid: intent.command.body, document: doc('Ещё не подтверждено') }] };
  const live = { pages: new Set<string>(), blocks: new Set<string>() };
  const kept = filter(input, live, { graphId: intent.graphId }); expect(kept.drafts).toEqual(input.drafts); expect(kept.focus).toEqual(input.focus);
  expect(kept.recoveryDraftUuids ?? []).toEqual([]);
  expect(filter({ ...payload(), drafts: input.drafts }, live).drafts).toEqual([]);
});

it('PR12 old ACK only clears its operation and quota or serialization failure retains intact newest input', () => {
  const first = pending(); const second = pending(first.graphId); const input = { ...payload(), pendingWorkspaceOperations: [first, second], drafts: [{ uuid: first.command.body, document: doc('Новее ACK') }] };
  const ack = ports().acknowledgeWorkspaceOperation(input, first.operationId); expect(ack.pendingWorkspaceOperations).toEqual([second]); expect(ack.drafts).toEqual(input.drafts);
  expect(input.pendingWorkspaceOperations).toHaveLength(2); // codec never mutates caller state.
  const failure = ports().persistSession(input, { write() { throw new Error('QuotaExceededError'); } });
  expect(failure).toMatchObject({ ok: false, payload: input, error: expect.stringContaining('QuotaExceededError') }); expect(failure.payload).toBe(input);
  const cyclic: Record<string, unknown> = {}; cyclic.self = cyclic; const malformed = { ...input, drafts: [{ uuid: first.command.body, document: cyclic }] };
  const serialization = ports().persistSession(malformed, { write() { throw new Error('must not write'); } }); expect(serialization.ok).toBe(false); expect(serialization.payload).toBe(malformed);
  let stored = ''; const success = ports().persistSession(input, { write(key, value) { expect(key).toBe(session.SESSION_KEY); stored = value; } });
  expect(success.ok).toBe(true); expect(session.decodeSession(JSON.parse(stored))).toEqual(input);
});

it('PR12 metadata bounds reject replay authorization without truncating independently valid documents', () => {
  const first = pending(); const draft = { uuid: first.command.body, document: doc('Текст нельзя отрезать') };
  for (const operations of [Array.from({ length: 33 }, () => pending(first.graphId)), [{ ...first, command: { ...first.command, displayTitle: 'x'.repeat(70_000) } }]]) {
    const decoded = session.decodeSession({ ...payload(), pendingWorkspaceOperations: operations, drafts: [draft] });
    expect(decoded).not.toBeNull(); expect(decoded!.drafts).toEqual([draft]); expect(record(decoded).pendingWorkspaceOperations ?? []).toEqual([]);
    expect(record(decoded).recoveryDraftUuids).toEqual([draft.uuid]);
  }
});
