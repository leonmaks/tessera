import {expect,it} from 'vitest';
import {createHash,randomUUID} from 'node:crypto';
import {createGraphDatabase} from '../../packages/graph-db/src/index.js';
import {createOutliner} from '../../packages/outliner/src/index.js';
import {createPortableEditorRuntime} from '../../packages/graph-worker/src/index.js';
import {plainTextToDocument} from '../../packages/domain/src/index.js';

it('operator block-type extension retains the underlying outliner fixture (candidate contract, not an upstream UI oracle)',async()=>{
 const uuid={next:randomUUID},graph=createGraphDatabase({path:':memory:',uuid,clock:{now:()=>1}}),outliner=createOutliner({graph,uuid});
 const page=(await outliner.createPage('Контроль')).uuid,parent=(await outliner.insertBlock({content:'Исходный текст',document:plainTextToDocument('Исходный текст'),position:{kind:'last-child',parent:page}})).uuid;
 await outliner.insertBlock({content:'Дочерний',position:{kind:'last-child',parent}});
 const runtime=createPortableEditorRuntime({graph,uuid,fingerprint:async input=>createHash('sha256').update(input).digest('hex')});
 try{
  const before=await runtime.read();
  for(const patch of [{kind:'meeting',meetingStart:'08:00',meetingEnd:'09:00'},{kind:'task',taskFrom:'2026-10-14',taskTo:'2026-10-16'},{kind:'note'}])await runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command:{kind:'block.metadata.set',uuid:parent,patch}});
  const after=await runtime.read();const structural=(blocks:typeof before.blocks)=>blocks.map(({metadata:_metadata,createdAt:_createdAt,updatedAt:_updatedAt,...block})=>block);
  expect(structural(after.blocks)).toEqual(structural(before.blocks));expect(after.pages).toEqual(before.pages);expect(after.blocks.find(b=>b.uuid===parent)?.metadata).toEqual({kind:'note',meetingStart:'08:00',meetingEnd:'09:00',taskFrom:'2026-10-14',taskTo:'2026-10-16'});
 }finally{await runtime.close();}
});
