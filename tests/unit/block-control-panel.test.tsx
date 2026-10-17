import { randomUUID, createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BasicBlockView } from '../../apps/web/src/basic-block-view.js';
import { projectBlockContent } from '../../apps/web/src/block-content-folding.js';
import { createGraphDatabase, type GraphDatabase } from '../../packages/graph-db/src/index.js';
import { createPortableEditorRuntime } from '../../packages/graph-worker/src/portable-editor-runtime.js';
import { editorSnapshotSchema } from '../../packages/domain/src/editor-protocol.js';

interface Times { readonly uuid: string; readonly createdAt: number; readonly updatedAt: number; }
async function times(graph: GraphDatabase): Promise<readonly Times[]> {
  const read=(graph as GraphDatabase & {entityTimestamps?:()=>Promise<readonly Times[]>}).entityTimestamps;
  expect(read,'authoritative timestamp read capability').toBeTypeOf('function');
  if(!read) throw new Error('timestamp projection unavailable');
  return read.call(graph);
}
it('authoritative timestamps survive retraction replay failure unrelated edits and reopen without writes',async()=>{
  let now=1000;const path=join(mkdtempSync(join(tmpdir(),'tessera-block-times-')),'graph.sqlite');
  const options={path,uuid:{next:randomUUID},clock:{now:()=>now}};
  let graph=createGraphDatabase(options);const uuid=randomUUID(),empty=randomUUID();
  try {
    await graph.transact({operationId:randomUUID(),source:'editor',assertions:[{kind:'entity.create',uuid},{kind:'entity.create',uuid:empty},{kind:'fact.set',entity:uuid,attribute:':test/content',value:'A'}]});
    expect(await times(graph)).toEqual(expect.arrayContaining([{uuid,createdAt:1000,updatedAt:1000},{uuid:empty,createdAt:1000,updatedAt:1000}]));
    now=2000;const request={operationId:randomUUID(),source:'editor',assertions:[{kind:'fact.retract',entity:uuid,attribute:':test/content',value:'A'}]};
    await graph.transact(request);now=3000;
    await graph.transact({operationId:randomUUID(),source:'editor',assertions:[{kind:'fact.set',entity:empty,attribute:':test/other',value:'B'}]});
    await graph.transact(request);
    await expect(graph.transact({operationId:randomUUID(),source:'editor',assertions:[{kind:'fact.set',entity:randomUUID(),attribute:':test/content',value:'Rejected'}]})).rejects.toThrow();
    const revision=graph.revision,facts=await graph.scan(['*']),before=await times(graph);
    expect(before.find(t=>t.uuid===uuid)).toEqual({uuid,createdAt:1000,updatedAt:2000});
    expect(Object.isFrozen(before)).toBe(true);expect(Object.isFrozen(before[0])).toBe(true);
    expect(await times(graph)).toEqual(before);expect(graph.revision).toBe(revision);expect(await graph.scan(['*'])).toEqual(facts);
    await graph.close();graph=createGraphDatabase(options);expect(await times(graph)).toEqual(before);
  } finally {await graph.close();}
});
it('snapshot timestamps are worker-owned and creation survives content undo with a new modification time',async()=>{
  let now=1000;const graph=createGraphDatabase({path:':memory:',uuid:{next:randomUUID},clock:{now:()=>now}});
  const runtime=createPortableEditorRuntime({graph,uuid:{next:randomUUID},fingerprint:async input=>createHash('sha256').update(input).digest('hex')});
  const run=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
  try {
    const page=(await run({kind:'page.create',title:'Metadata'})).focus!;
    now=2000;const inserted=await run({kind:'block.insert',parent:page,content:'A'}),uuid=inserted.focus!;
    expect(inserted.snapshot.blocks.find(b=>b.uuid===uuid)).toMatchObject({createdAt:2000,updatedAt:2000});
    now=4000;const changed=await run({kind:'block.update',uuid,content:'B'});
    expect(changed.snapshot.blocks.find(b=>b.uuid===uuid)).toMatchObject({content:'B',createdAt:2000,updatedAt:4000});
    now=5000;const undone=await run({kind:'history.undo'});
    expect(undone.snapshot.blocks.find(b=>b.uuid===uuid)).toMatchObject({content:'A',createdAt:2000,updatedAt:5000});
    const before=await runtime.read();now=6000;expect(await runtime.read()).toEqual(before);
  } finally {await runtime.close();}
});
it('snapshot validates optional safe timestamp metadata and continues to accept legacy blocks',()=>{
  const uuid=randomUUID(),page=randomUUID();
  const block={uuid,kind:'block',content:'A',parent:page,page,order:'a'};
  const snapshot={revision:1,pages:[{uuid:page,kind:'page',content:'P'}],blocks:[block],canUndo:false,canRedo:false};
  expect(editorSnapshotSchema.safeParse(snapshot).success).toBe(true);
  expect(editorSnapshotSchema.safeParse({...snapshot,blocks:[{...block,createdAt:0,updatedAt:2000}]}).success).toBe(true);
  for(const value of [-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'2000']) {
    expect(editorSnapshotSchema.safeParse({...snapshot,blocks:[{...block,createdAt:value}]}).success).toBe(false);
    expect(editorSnapshotSchema.safeParse({...snapshot,blocks:[{...block,updatedAt:value}]}).success).toBe(false);
  }
});
it('timestamp formatter uses local YY.MM.DD HH:mm with padding and no invented legacy dates',async()=>{
  const path='../../apps/web/src/block-timestamps.js';
  const {formatBlockTimestamp}=await import(path) as {formatBlockTimestamp(value:number|undefined):string};
  expect(formatBlockTimestamp(new Date(2026,0,2,3,4).getTime())).toBe('26.01.02 03:04');
  expect(formatBlockTimestamp(new Date(2000,11,31,23,59).getTime())).toBe('00.12.31 23:59');
  for(const value of [undefined,-1,NaN,Infinity,Number.MAX_SAFE_INTEGER+1])expect(formatBlockTimestamp(value)).toBe('—');
});

it('footer puts committed labels and only the parent triangle below the text in reading and editing',()=>{
  const created=new Date(2026,0,2,3,4),updated=new Date(2026,0,3,15,6);
  const metadata={timestamps:{createdAt:created.getTime(),updatedAt:updated.getTime()}};
  const projection=projectBlockContent({type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'TEXT'}]}]});
  for(const hasChildren of [true,false])for(const editing of [false,true]) {
    const html=renderToStaticMarkup(<BasicBlockView {...metadata} uuid="example" projection={projection} state={{mode:'auto',height:84}} full="TEXT" descendants={{hasChildren,expanded:true,onToggle(){}}} {...(editing?{editing:{content:<div contentEditable suppressContentEditableWarning>EDIT</div>,menu:null,host:{current:null},handlers:{}}}:{})} onChange={()=>{}} onMouseDown={()=>{}} onActivate={()=>{}} />);
    expect(html).toContain('class="basic-block-controls"');
    expect(html.indexOf('basic-block-controls')).toBeGreaterThan(html.indexOf('id="block-content-example"'));
    expect(html).toContain('Создан:');expect(html).toContain('26.01.02 03:04');expect(html).toContain('Изменен:');expect(html).toContain('26.01.03 15:06');
    expect(html).toContain(created.toISOString());expect(html).toContain(updated.toISOString());
    expect(html.includes('basic-descendants')).toBe(hasChildren);
    if(hasChildren)expect(html.indexOf('basic-descendants')).toBeGreaterThan(html.indexOf('basic-block-controls'));
  }
});
