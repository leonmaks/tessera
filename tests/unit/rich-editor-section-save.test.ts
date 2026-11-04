import {expect,it} from 'vitest';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createEditorRuntime} from '../../packages/graph-worker/src/editor-runtime.js';
const fixture=JSON.parse(readFileSync('tests/fixtures/editor/rich-editor-section-caret-ack.json','utf8')) as unknown;
it('RES01-09 RES04-08 independent title/body styles survive a real SQLite owner restart',async()=>{
 const path=join(mkdtempSync(join(tmpdir(),'section-save-')),'graph.sqlite');let runtime=createEditorRuntime(path);
 const run=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{const root=(await run({kind:'page.create',title:'Section'})).focus!,id=(await run({kind:'block.insert',parent:root,content:'Before'})).focus!;
  await run({kind:'block.content.set',uuid:id,document:fixture});const before=await runtime.read();await runtime.close();runtime=createEditorRuntime(path);const reopened=await runtime.read();expect({pages:reopened.pages,blocks:reopened.blocks,revision:reopened.revision}).toEqual({pages:before.pages,blocks:before.blocks,revision:before.revision});expect(reopened.blocks.find(b=>b.uuid===id)?.document).toEqual(fixture);
 }finally{await runtime.close();}
});
it('RES01-13 stale styled input leaves authoritative state unchanged and remains available to its caller',async()=>{
 const runtime=createEditorRuntime(':memory:');const run=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{const root=(await run({kind:'page.create',title:'Stale'})).focus!,id=(await run({kind:'block.insert',parent:root,content:'Before'})).focus!,revision=(await runtime.read()).revision;
  await run({kind:'block.update',uuid:id,content:'Foreign'});const before=await runtime.read(),draft=structuredClone(fixture);
  await expect(runtime.execute({operationId:randomUUID(),revision,command:{kind:'block.content.set',uuid:id,document:draft}})).rejects.toThrow('STALE');expect(await runtime.read()).toEqual(before);expect(draft).toEqual(fixture);
 }finally{await runtime.close();}
});
it('RES01-18 closed content projects genuine references but code literals remain literal',async()=>{
 const runtime=createEditorRuntime(':memory:');const run=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{const root=(await run({kind:'page.create',title:'Refs'})).focus!,id=(await run({kind:'block.insert',parent:root,content:'Before'})).focus!;const document=JSON.parse(readFileSync('tests/fixtures/editor/rich-editor-section-01.json','utf8')) as {content:{type:string;attrs?:{open:boolean}}[]};document.content.find(n=>n.type==='details')!.attrs={open:false};
  await run({kind:'block.content.set',uuid:id,document});expect(await runtime.backlinks('page','Genuine')).toEqual([id]);expect(await runtime.backlinks('page','Literal')).toEqual([]);const saved=(await runtime.read()).blocks.find(b=>b.uuid===id)!;expect(saved.content).toContain('Первый вариант');expect(saved.content).not.toContain('Раскрыть секцию');
 }finally{await runtime.close();}
});

