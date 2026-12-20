import {expect,it} from 'vitest';
import {randomUUID} from 'node:crypto';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createEditorRuntime} from '../../packages/graph-worker/src/editor-runtime.js';

const paragraph=(text='')=>({type:'paragraph',content:text?[{type:'text',text}]:[]});
const tableDocument=(rows:number,columns:number)=>({type:'doc',schema:1,content:[{type:'table',content:Array.from({length:rows},()=>({type:'tableRow',content:Array.from({length:columns},()=>({type:'tableCell',content:[paragraph()]}))}))}]});

for(const [rows,columns] of [[1,1],[2,3]] as const)it(`RBT23 empty ${rows}x${columns} table remains after settle and actual SQLite owner restart`,async()=>{
 const path=join(mkdtempSync(join(tmpdir(),'rbt-empty-')),'graph.sqlite');
 let runtime=createEditorRuntime(path);
 const execute=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{
  const page=(await execute({kind:'page.create',title:'Empty table'})).focus!;
  const block=(await execute({kind:'block.insert',parent:page,content:'Before'})).focus!;
  const document=tableDocument(rows,columns);
  await execute({kind:'block.content.set',uuid:block,document});
  await execute({kind:'block.content.settle',uuid:block,document});
  const saved=await runtime.read();
  expect(saved.blocks.find(value=>value.uuid===block)?.document).toEqual(document);
  expect(saved.blocks.find(value=>value.uuid===block)).toMatchObject({parent:page,page});
  await runtime.close();runtime=createEditorRuntime(path);
  const reopened=await runtime.read();
  expect(reopened.blocks).toEqual(saved.blocks);
  expect(reopened.revision).toBe(saved.revision);
 }finally{await runtime.close();}
});

it('RBT24 explicitly removing the final table restores reversible empty leaf settlement',async()=>{
 const runtime=createEditorRuntime(':memory:');
 const execute=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{
  const page=(await execute({kind:'page.create',title:'Remove table'})).focus!;
  const block=(await execute({kind:'block.insert',parent:page,content:'Before'})).focus!;
  await execute({kind:'block.content.set',uuid:block,document:tableDocument(1,1)});
  await execute({kind:'block.content.settle',uuid:block,document:{type:'doc',schema:1,content:[paragraph()]}});
  expect((await runtime.read()).blocks.some(value=>value.uuid===block)).toBe(false);
  await execute({kind:'history.undo'});
  expect((await runtime.read()).blocks.some(value=>value.uuid===block)).toBe(true);
 }finally{await runtime.close();}
});
