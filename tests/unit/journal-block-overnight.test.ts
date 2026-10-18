import {expect,it} from 'vitest';import {randomUUID} from 'node:crypto';
import {journalBlockMetadataSchema,editorRequestSchema,editorReplySchema,asUUID,planJournalBlockMetadata,journalBlockMetadataAttribute} from '@tessera-ts/domain';
import {createEditorRuntime} from '../../packages/graph-worker/src/editor-runtime.js';import {pathFor} from '../support/project-journal-runtime.js';
it('validates typed overnight offsets, rejecting unmarked reversal, malformed or dangling offsets and full days',()=>{
 for(const offsets of [{meetingEndDayOffset:1},{meetingStartDayOffset:-1}])expect(journalBlockMetadataSchema.safeParse({kind:'meeting',meetingStart:'23:45',meetingEnd:'00:15',...offsets}).success).toBe(true);
 for(const extra of [{meetingStart:'12:00',meetingEnd:'11:00'},{meetingEndDayOffset:0.5},{meetingEndDayOffset:2},{meetingEndDayOffset:'1'},{meetingEndDayOffset:1},{meetingStart:'10:00',meetingEnd:'10:00',meetingEndDayOffset:1}])expect(journalBlockMetadataSchema.safeParse({kind:'meeting',...extra}).success).toBe(false);
 const request=editorRequestSchema.parse({operationId:randomUUID(),revision:0,command:{kind:'block.metadata.set',uuid:randomUUID(),patch:{meetingStartDayOffset:-1}}});expect(request.command.kind).toBe('block.metadata.set');
 const uuid=asUUID(randomUUID());expect(()=>planJournalBlockMetadata(uuid,{kind:'meeting',meetingStart:'23:45',meetingEnd:'00:15',meetingEndDayOffset:1},[{uuid,attributes:{':outliner/kind':['block']}},{uuid:asUUID('23000000-0000-4000-8000-000000000007'),attributes:{':property/name':['foreign']}}])).toThrow(/SCHEMA_CONFLICT/);
});
it('commits overnight clocks and offsets atomically with undo replay identity and persistent restart',async()=>{
 const path=pathFor();let runtime=createEditorRuntime(path);const send=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{
 const day=(await send({kind:'journal.open',date:'2026-10-14'})).focus!,uuid=(await send({kind:'block.insert',parent:day,content:'Overnight'})).focus!,child=(await send({kind:'block.insert',parent:uuid,content:'Child'})).focus!;
 await send({kind:'block.metadata.set',uuid,patch:{kind:'meeting',meetingStart:'10:00',meetingEnd:'11:00',taskFrom:'2026-10-14'}});const before=await runtime.read();
 const patch={meetingStart:'23:45',meetingEnd:'00:15',meetingEndDayOffset:1};const result=await send({kind:'block.metadata.set',uuid,patch});expect(result.snapshot.revision).toBe(before.revision+1);expect(editorReplySchema.parse(result).snapshot.blocks.find(b=>b.uuid===uuid)?.metadata).toMatchObject(patch);
 await send({kind:'history.undo'});expect((await runtime.read()).blocks.find(b=>b.uuid===uuid)?.metadata).toEqual(before.blocks.find(b=>b.uuid===uuid)?.metadata);await send({kind:'history.redo'});
 for(const kind of ['task','note','meeting'])await send({kind:'block.metadata.set',uuid,patch:{kind}});
 const after=await runtime.read();expect(after.blocks.find(b=>b.uuid===child)).toEqual(before.blocks.find(b=>b.uuid===child));expect(after.blocks.find(b=>b.uuid===uuid)?.metadata?.taskFrom).toBe('2026-10-14');
 await expect(runtime.execute({operationId:randomUUID(),revision:0,command:{kind:'block.metadata.set',uuid,patch:{meetingEndDayOffset:null}}})).rejects.toThrow(/STALE/);expect(await runtime.read()).toEqual(after);
 await runtime.close();runtime=createEditorRuntime(path);const reopened=await runtime.read();expect(reopened.revision).toBe(after.revision);expect(reopened.pages).toEqual(after.pages);expect(reopened.blocks).toEqual(after.blocks);
 await send({kind:'block.metadata.set',uuid,patch:{meetingEnd:null,meetingEndDayOffset:null}});expect((await runtime.read()).blocks.find(b=>b.uuid===uuid)?.metadata).not.toHaveProperty('meetingEndDayOffset');
 const stable=await runtime.read();for(const patch of [{meetingEndDayOffset:1},{meetingStart:'12:00',meetingEnd:'11:00'},{meetingEnd:'23:45',meetingEndDayOffset:1}]){await expect(send({kind:'block.metadata.set',uuid,patch})).rejects.toThrow();expect(await runtime.read()).toEqual(stable);}
 expect(journalBlockMetadataAttribute('meetingEndDayOffset')).toContain('000000000007');
 }finally{await runtime.close();}
});
