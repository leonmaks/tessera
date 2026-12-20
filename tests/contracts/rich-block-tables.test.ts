import {it,expect} from 'vitest';
import {randomUUID,createHash} from 'node:crypto';
import {createGraphDatabase} from '../../packages/graph-db/src/index.js';
import {createPortableEditorRuntime} from '../../packages/graph-worker/src/portable-editor-runtime.js';
import {createRichTable} from '@tessera-ts/domain';
import {semanticReferencesAttribute} from '../../packages/outliner/src/index.js';

async function setup(){
 const uuid={next:randomUUID};
 const graph=createGraphDatabase({path:':memory:',uuid,clock:{now:()=>1794500000000}});
 const runtime=createPortableEditorRuntime({graph,uuid,fingerprint:async value=>createHash('sha256').update(value).digest('hex')});
 const run=async(command:unknown,operationId=randomUUID(),revision?:number)=>runtime.execute({operationId,revision:revision??(await runtime.read()).revision,command});
 const page=(await run({kind:'page.create',title:'Table contracts'})).focus!;
 const block=(await run({kind:'block.insert',parent:page,content:'Preceding text'})).focus!;
 return{graph,runtime,run,page,block};
}

it('RBT19 RBT23 table content commits once, unchanged settle is no-op and shared undo restores preceding text',async()=>{
 const{graph,runtime,run,block}=await setup();
 try{
  const before=await runtime.read(),reports:unknown[]=[];graph.subscribePostCommit(report=>{reports.push(report);});
  const operationId=randomUUID(),document={type:'doc',schema:1,content:[createRichTable({rows:1,columns:1,headers:'none'})]};
  await run({kind:'block.content.set',uuid:block,document},operationId);
  expect((await runtime.read()).revision).toBe(before.revision+1);expect(reports).toHaveLength(1);expect(reports[0]).toMatchObject({operationId});
  await run({kind:'block.content.settle',uuid:block,document});
  expect(reports).toHaveLength(1);expect((await runtime.read()).blocks.find(value=>value.uuid===block)?.document).toEqual(document);
  await run({kind:'history.undo'});expect((await runtime.read()).blocks).toEqual(before.blocks);
 }finally{await runtime.close();}
});

it('RBT20 stale table saves preserve foreign authoritative content and leave the supplied draft untouched',async()=>{
 const{runtime,run,block}=await setup();
 try{
  const revision=(await runtime.read()).revision;
  const draft={type:'doc',schema:1,content:[createRichTable({rows:3,columns:3,headers:'both'})]},beforeDraft=JSON.stringify(draft);
  await run({kind:'block.update',uuid:block,content:'Foreign content'});const foreign=await runtime.read();
  await expect(run({kind:'block.content.set',uuid:block,document:draft},randomUUID(),revision)).rejects.toThrow(/STALE/);
  expect(await runtime.read()).toEqual(foreign);expect(JSON.stringify(draft)).toBe(beforeDraft);
 }finally{await runtime.close();}
});
it.each(['block.insert','block.content.set','block.content.settle'] as const)('RBT15 oversized table projection is rejected before any authoritative commit or publication: %s',async kind=>{
 const{graph,runtime,run,page,block}=await setup();try{const before=await runtime.read(),reports:unknown[]=[];graph.subscribePostCommit(report=>{reports.push(report);});const document={type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'paragraph',content:[{type:'text',text:'x'.repeat(200001)}]}]}]}]}]};await expect(run(kind==='block.insert'?{kind,parent:page,content:'',document}:{kind,uuid:block,document})).rejects.toThrow();expect(graph.revision).toBe(before.revision);expect(reports).toHaveLength(0);expect(await runtime.read()).toEqual(before);
 }finally{await runtime.close();}
});

it('RBT22 cell and list references derive independently, exclude code, and survive internal moves',async()=>{
 const{graph,runtime,run,block}=await setup();try{
  const paragraph=(text:string,code=false)=>({type:'paragraph',content:[{type:'text',text,...(code?{marks:[{type:'code'}]}:{})}]});
  const cells=[{type:'tableCell',content:[paragraph('[[Real]] ((00000000-0000-4000-8000-000000000099))')]},{type:'tableCell',content:[paragraph('[[Never]]',true)]},{type:'tableCell',content:[{type:'bulletList',content:[{type:'listItem',content:[paragraph('[[List]]')]}]}]},{type:'tableCell',content:[paragraph('[[Split')]},{type:'tableCell',content:[paragraph('Fragment]]')]}];
  const references=async()=>{const value=(await graph.scan([semanticReferencesAttribute])).find(e=>e.uuid===block)?.attributes[semanticReferencesAttribute]?.[0];if(typeof value!=='string')throw Error('Missing committed references');return JSON.parse(value) as unknown;};
  const document={type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:cells}]}]};await run({kind:'block.content.set',uuid:block,document});
  const expected={pages:['List','Real'],blocks:['00000000-0000-4000-8000-000000000099'],tags:[],links:[],embeds:[]};expect(await references()).toEqual(expected);
  await run({kind:'block.content.set',uuid:block,document:{...document,content:[{type:'table',content:[{type:'tableRow',content:[cells[2],cells[0],cells[1],cells[3],cells[4]]}]}]}});expect(await references()).toEqual(expected);
 }finally{await runtime.close();}
});
