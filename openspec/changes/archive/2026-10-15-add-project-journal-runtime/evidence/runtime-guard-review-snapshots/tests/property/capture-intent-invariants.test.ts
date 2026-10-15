import { expect, it } from 'vitest';
import fc from 'fast-check';
import * as session from '../../apps/web/src/session.js';
import { id, captureCommand, doc, record } from '../support/project-journal-runtime.js';

it('PR12 arbitrary rich text survives foreign/malformed recovery once without metadata document copies', () => {
  fc.assert(fc.property(fc.string({ minLength: 1, maxLength: 400 }), fc.boolean(), (text, malformed) => {
    const command = captureCommand(); const intent = { kind: 'workspace.command', protocolVersion: 1, graphId: id(), operationId: id(), expectedRevision: 1, command };
    const document = doc(text); const input = { version: 1 as const, pageId: null, collapsed: [], selected: [], maxBlock: null, scrollY: 0, focus: { uuid: command.body, offset: 0 }, drafts: [{ uuid: command.body, document }], pendingWorkspaceOperations: [malformed ? { ...intent, protocolVersion: 99 } : intent] };
    const decoded = session.decodeSession(JSON.parse(session.encodeSession(input))); expect(decoded).not.toBeNull();
    const filter = session.filterSession as (raw: session.SessionPayload, live: { pages: Set<string>; blocks: Set<string> }, context: { graphId: string }) => session.SessionPayload;
    const result = filter(decoded!, { pages: new Set(), blocks: new Set([command.body]) }, { graphId: id() });
    expect(result.drafts).toEqual([{ uuid: command.body, document }]); expect(result.focus).toBeNull(); expect(record(result).recoveryDraftUuids).toEqual([command.body]);
    expect(JSON.stringify(record(result).pendingWorkspaceOperations ?? [])).not.toContain('"document"');
    expect(filter(result, { pages: new Set(), blocks: new Set([command.body]) }, { graphId: id() })).toEqual(result);
  }), { seed: 20310319, numRuns: 40 });
});
