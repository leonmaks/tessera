import {expect,it} from 'vitest';
import {randomUUID} from 'node:crypto';
import {createEditorRuntime} from '../../packages/graph-worker/src/editor-runtime.js';
import {editorRequestSchema,plainTextToDocument,asUUID,planJournalBlockMetadata,readJournalBlockMetadata,journalBlockMetadataRegistry,journalBlockMetadataAttribute} from '../../packages/domain/src/index.js';
import {pathFor} from '../support/project-journal-runtime.js';

it('journal block metadata retains identity text children hidden bounds undo and restart',async()=>{
 const path=pathFor();let runtime=createEditorRuntime(path);
 const send=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{
  const day=(await send({kind:'journal.open',date:'2026-10-14'})).focus!;
  const parent=(await send({kind:'block.insert',parent:day,content:'Текст',document:plainTextToDocument('Текст')})).focus!;
  const child=(await send({kind:'block.insert',parent,content:'Вложенный'})).focus!;
  const before=await runtime.read();const original=before.blocks.find(b=>b.uuid===parent)!;
  await send({kind:'block.metadata.set',uuid:parent,patch:{kind:'meeting',meetingStart:'10:00',meetingEnd:'10:45'}});
  expect((await runtime.read()).revision).toBe(before.revision+1);
  await send({kind:'block.metadata.set',uuid:parent,patch:{kind:'task',taskFrom:'2026-10-14',taskTo:'2026-10-16'}});
  await send({kind:'block.metadata.set',uuid:parent,patch:{kind:'note'}});
  const saved=await runtime.read(),block=saved.blocks.find(b=>b.uuid===parent)!;
  expect(Reflect.get(block,'metadata')).toEqual({kind:'note',meetingStart:'10:00',meetingEnd:'10:45',taskFrom:'2026-10-14',taskTo:'2026-10-16'});
  for(const key of ['uuid','content','document','parent','page','order'] as const)expect(block[key]).toEqual(original[key]);
  expect(saved.blocks.find(b=>b.uuid===child)).toEqual(before.blocks.find(b=>b.uuid===child));expect(saved.pages).toEqual(before.pages);
  await send({kind:'history.undo'});expect(Reflect.get((await runtime.read()).blocks.find(b=>b.uuid===parent)!,'metadata')).toMatchObject({kind:'task'});
  await send({kind:'history.redo'});await runtime.close();runtime=createEditorRuntime(path);
  expect(Reflect.get((await runtime.read()).blocks.find(b=>b.uuid===parent)!,'metadata')).toEqual(Reflect.get(block,'metadata'));
 }finally{await runtime.close();}
});

it('optional bounds clear individually and invalid/stale/no-op edits commit nothing',async()=>{
 const runtime=createEditorRuntime(pathFor());const send=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{
  const page=(await send({kind:'journal.open',date:'2026-10-14'})).focus!;const uuid=(await send({kind:'block.insert',parent:page,content:'A'})).focus!;
  await send({kind:'block.metadata.set',uuid,patch:{kind:'meeting'}});
  const blank=await runtime.read();await send({kind:'block.metadata.set',uuid,patch:{kind:'meeting'}});expect(await runtime.read()).toEqual(blank);
  for(const patch of [{meetingStart:'24:00'},{taskFrom:'2026-02-30'},{meetingStart:'12:00',meetingEnd:'11:00'},{taskFrom:'2026-10-20',taskTo:'2026-10-19'},{kind:'other'},{unknown:true},{}]){
   await expect(send({kind:'block.metadata.set',uuid,patch})).rejects.toThrow();expect(await runtime.read()).toEqual(blank);
  }
  await expect(runtime.execute({operationId:randomUUID(),revision:0,command:{kind:'block.metadata.set',uuid,patch:{kind:'task'}}})).rejects.toThrow(/STALE/);expect(await runtime.read()).toEqual(blank);
  await send({kind:'block.metadata.set',uuid,patch:{meetingEnd:'11:00'}});
  await send({kind:'block.metadata.set',uuid,patch:{meetingEnd:null,taskFrom:'2026-10-14'}});
  expect(Reflect.get((await runtime.read()).blocks[0]!,'metadata')).toEqual({kind:'meeting',taskFrom:'2026-10-14'});
  await expect(send({kind:'block.metadata.set',uuid:page,patch:{kind:'task'}})).rejects.toThrow();
  await send({kind:'block.metadata.set',uuid,patch:{kind:'note'}});await send({kind:'block.content.settle',uuid,document:plainTextToDocument('')});
  expect((await runtime.read()).blocks.some(b=>b.uuid===uuid)).toBe(true);
  await send({kind:'block.delete',uuids:[uuid]});const deleted=await runtime.read();await expect(send({kind:'block.metadata.set',uuid,patch:{kind:'task'}})).rejects.toThrow(/NOT_FOUND/);expect(await runtime.read()).toEqual(deleted);
 }finally{await runtime.close();}
});

it('empty meaningful blocks survive settlement while default notes keep empty cleanup',async()=>{
 const runtime=createEditorRuntime(pathFor());const send=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{
  const page=(await send({kind:'journal.open',date:'2026-10-14'})).focus!;
  for(const kind of ['meeting','task','note']){
   const uuid=(await send({kind:'block.insert',parent:page,content:''})).focus!;
   await send({kind:'block.metadata.set',uuid,patch:{kind}});
   await send({kind:'block.content.settle',uuid,document:plainTextToDocument('')});
   expect((await runtime.read()).blocks.some(b=>b.uuid===uuid)).toBe(kind!=='note');
  }
 }finally{await runtime.close();}
});

it('metadata is a validated semantic editor command',()=>{
 expect(editorRequestSchema.parse({operationId:randomUUID(),revision:0,command:{kind:'block.metadata.set',uuid:randomUUID(),patch:{kind:'note'}}}).command.kind).toBe('block.metadata.set');
});

it('reserved schema conflicts and invalid cardinality fail before a metadata plan',()=>{
 const uuid=asUUID(randomUUID()),target={uuid,attributes:{':outliner/kind':['block']}};
 expect(()=>planJournalBlockMetadata(uuid,{kind:'meeting'},[target,{uuid:journalBlockMetadataRegistry.kind,attributes:{':outliner/kind':['page']}}])).toThrow(/SCHEMA_CONFLICT/);
 expect(()=>readJournalBlockMetadata({[journalBlockMetadataAttribute('kind')]:['note','task']})).toThrow(/CARDINALITY/);
 expect(()=>readJournalBlockMetadata({[journalBlockMetadataAttribute('taskFrom')]:['2026-02-30']})).toThrow();
 expect(planJournalBlockMetadata(uuid,{kind:'note'},[target])).toEqual({effects:[],retainedEffects:[]});
 expect(readJournalBlockMetadata({})).toBeUndefined();
});
