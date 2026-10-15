import { it, expect } from 'vitest';
import fc from 'fast-check';
import { plainTextToDocument } from '@tessera-ts/domain';
import { decodeSession, filterSession, acknowledgeWorkspaceOperation } from '../../apps/web/src/session.js';
import type { SessionPayload } from '../../apps/web/src/session.js';
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
it('PJ16/51/52 interleaved old ACK and foreign/reversed recovery preserve the single latest rich draft', () => {
  fc.assert(fc.property(fc.array(fc.string({ minLength: 1, maxLength: 40 }), { minLength: 1, maxLength: 10 }), fc.boolean(), fc.boolean(), (texts, foreign, reversed) => {
    const operationId=uuid(2); const graphId=uuid(1); const body=uuid(4);
    const payload: SessionPayload={version:1,pageId:null,collapsed:[],selected:[],maxBlock:null,scrollY:0,focus:null,
      drafts:[{uuid:body,document:plainTextToDocument(texts.at(-1)!)}],pendingWorkspaceOperations:[{
        kind:'workspace.command',protocolVersion:1,graphId,operationId,expectedRevision:1,
        command:{kind:'event.create',uuid:uuid(3),eventKind:'note',recordingDate:'2031-03-19',notesRoot:uuid(5),body},
      }]};
    const decoded=decodeSession(JSON.parse(JSON.stringify(payload)))!;
    const restored=filterSession(decoded,{pages:new Set(),blocks:new Set()},{graphId:foreign?uuid(6):graphId,...(reversed?{outcomes:{[operationId]:'reversed' as const}}:{})});
    const oldAck=acknowledgeWorkspaceOperation(restored,uuid(7)); expect(oldAck.drafts).toEqual(payload.drafts);
    expect(oldAck.pendingWorkspaceOperations).toHaveLength(1); expect(JSON.stringify(oldAck.pendingWorkspaceOperations)).not.toContain('document');
    if(foreign||reversed) expect(oldAck.recoveryDraftUuids).toEqual([body]); else expect(oldAck.recoveryDraftUuids??[]).toEqual([]);
  }), { seed: 20261015, numRuns: 50 });
});
