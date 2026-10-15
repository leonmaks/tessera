import { it, expect } from 'vitest';
import fc from 'fast-check';
import { plainTextToDocument } from '@tessera-ts/domain';
import { decodeSession, filterSession, acknowledgeWorkspaceOperation } from '../../apps/web/src/session.js';
import type { SessionPayload } from '../../apps/web/src/session.js';
import { createProjectCapture } from '../../apps/web/src/project-capture.js';
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
it('distinct explicit targeted operations retain both operation identities before the queue drains', () => {
  const coordinator=createProjectCapture({identity:()=>({graphId:uuid(1),revision:1}),execute:async()=>{throw new Error('No execution during stage');},refresh:async()=>{},persist:()=>{},changed:()=>{},error:()=>{},recoverBody:()=>{}});
  const first=coordinator.stage({kind:'event.project.add',uuid:uuid(2),projectUuid:uuid(3)});
  const second=coordinator.stage({kind:'event.project.add',uuid:uuid(2),projectUuid:uuid(4)});
  expect(coordinator.operations().map(request=>request.operationId)).toEqual([first.operationId,second.operationId]);
});
it('only unsent scalar input coalesces to the newest immutable operation',()=>{
  const coordinator=createProjectCapture({identity:()=>({graphId:uuid(1),revision:1}),execute:async()=>{throw new Error('No execution during stage');},refresh:async()=>{},persist:()=>{},changed:()=>{},error:()=>{},recoverBody:()=>{}});
  const old=coordinator.stage({kind:'event.rename',uuid:uuid(2),displayTitle:'First'},true);
  const latest=coordinator.stage({kind:'event.rename',uuid:uuid(2),displayTitle:'Latest'},true);
  expect(old.operationId).not.toBe(latest.operationId);expect(coordinator.operations()).toEqual([latest]);
});
it('missing-owner metadata remains in the carrier as recovery-only without an active retry loop',async()=>{
  const coordinator=createProjectCapture({identity:()=>({graphId:uuid(1),revision:1}),execute:async()=>{throw new Error('Must not execute absent-owner mutation');},prepare:async()=>{throw new Error('RECOVERY_ONLY_OWNER_MISSING');},refresh:async()=>{},persist:()=>{},changed:()=>{},error:()=>{},recoverBody:()=>{}});
  const request=coordinator.stage({kind:'event.rename',uuid:uuid(2),displayTitle:'Keep this'});
  await expect(coordinator.drain()).rejects.toThrow('RECOVERY_ONLY_OWNER_MISSING');
  expect(coordinator.operations()).toEqual([request]);expect(coordinator.active()).toEqual([]);expect(coordinator.recovery()).toEqual([request]);
});
it('only unsent scalar input coalesces to the newest immutable operation',()=>{
  const coordinator=createProjectCapture({identity:()=>({graphId:uuid(1),revision:1}),execute:async()=>{throw new Error('No execution during stage');},refresh:async()=>{},persist:()=>{},changed:()=>{},error:()=>{},recoverBody:()=>{}});
  const old=coordinator.stage({kind:'event.rename',uuid:uuid(2),displayTitle:'First'},true);
  const latest=coordinator.stage({kind:'event.rename',uuid:uuid(2),displayTitle:'Latest'},true);
  expect(old.operationId).not.toBe(latest.operationId);expect(coordinator.operations()).toEqual([latest]);
});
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
