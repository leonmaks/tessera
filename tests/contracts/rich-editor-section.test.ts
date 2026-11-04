import {expect,it} from 'vitest';
import {randomUUID,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createGraphDatabase} from '../../packages/graph-db/src/index.js';
import {createPortableEditorRuntime} from '../../packages/graph-worker/src/portable-editor-runtime.js';
const fixture=JSON.parse(readFileSync('tests/fixtures/editor/rich-editor-section-caret-ack.json','utf8')) as unknown;
const empty={type:'doc',schema:1,content:[{type:'details',content:[{type:'detailsSummary',content:[]},{type:'detailsContent',content:[{type:'paragraph',content:[]}]}]}]};
async function setup(){const uuid={next:randomUUID},graph=createGraphDatabase({path:':memory:',uuid,clock:{now:()=>20261104}}),runtime=createPortableEditorRuntime({graph,uuid,fingerprint:async s=>createHash('sha256').update(s).digest('hex')});const run=async(command:unknown,operationId=randomUUID())=>runtime.execute({operationId,revision:(await runtime.read()).revision,command});const page=(await run({kind:'page.create',title:'Contract'})).focus!,id=(await run({kind:'block.insert',parent:page,content:'Before'})).focus!;return{runtime,graph,run,page,id};}
it('RES01-10 RES04-07 one batch commits/publishes once; duplicate is no-op; actual shared undo restores identity',async()=>{
 const{runtime,graph,run,id}=await setup();try{const before=await runtime.read();const reports:unknown[]=[];graph.subscribePostCommit(r=>{reports.push(r);});const operationId=randomUUID();const saved=await run({kind:'block.content.set',uuid:id,document:fixture},operationId);expect(saved.snapshot.revision).toBe(before.revision+1);expect(reports).toHaveLength(1);expect(reports[0]).toMatchObject({operationId});await run({kind:'block.content.set',uuid:id,document:fixture});expect(reports).toHaveLength(1);const undone=await run({kind:'history.undo'});expect(undone.snapshot.blocks).toEqual(before.blocks);expect(undone.snapshot.pages).toEqual(before.pages);
 }finally{await runtime.close();}
});
for(const children of [false,true])it(`RES01-11 empty section settles correctly with children=${children}`,async()=>{
 const{runtime,run,id}=await setup();try{const child=children?(await run({kind:'block.insert',parent:id,content:'Child'})).focus:undefined;await run({kind:'block.content.set',uuid:id,document:empty});expect((await runtime.read()).blocks.some(b=>b.uuid===id)).toBe(true);const settled=await run({kind:'block.content.settle',uuid:id,document:empty});expect(settled.snapshot.blocks.some(b=>b.uuid===id)).toBe(children);if(child)expect(settled.snapshot.blocks.find(b=>b.uuid===child)?.parent).toBe(id);else{const undo=await run({kind:'history.undo'});expect(undo.snapshot.blocks.find(b=>b.uuid===id)?.content.trim()).toBe('');}
 }finally{await runtime.close();}
});
for(const level of [0,7,-1,1.5,'2',null])it(`RES04-13 invalid level ${String(level)} is rejected atomically without history or publication`,async()=>{
 const{runtime,graph,run,id}=await setup();try{await run({kind:'block.content.set',uuid:id,document:fixture});const before=await runtime.read();let count=0;graph.subscribePostCommit(()=>{count++;});const input=structuredClone(fixture) as {content:{type:string;content?:{type:string;attrs?:unknown}[]}[]};input.content.find(n=>n.type==='details')!.content![0]!.attrs={level};const retained=JSON.stringify(input);await expect(run({kind:'block.content.set',uuid:id,document:input})).rejects.toThrow();expect(await runtime.read()).toEqual(before);expect(count).toBe(0);expect(JSON.stringify(input)).toBe(retained);
 }finally{await runtime.close();}
});
