import {it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {z} from 'zod';
import {inspectPinnedUpstream} from '../../packages/compatibility-oracle/src/index.js';
import {baseline,sha} from '../support/harness.js';
import {createEditorRuntime} from '../../packages/graph-worker/src/editor-runtime.js';
import {documentToPlainText,parseRichDocument,createRichTable,sortRichTable,applyRichTableView,createRichTableView,type EditorSnapshot} from '@tessera-ts/domain';

const entity=z.strictObject({uuid:z.uuid(),title:z.string()});
const fixtureSchema=z.strictObject({page:entity,root:entity.extend({edited:z.string()}),child:entity,sibling:entity});
const node=z.strictObject({uuid:z.uuid(),kind:z.enum(['page','block']),content:z.string(),children:z.array(z.uuid()),parent:z.uuid().optional(),page:z.uuid().optional()});
const output=(value:string):unknown=>JSON.parse(value.trim().split(/\r?\n/).at(-1)!);
it('RTS201 RTS209 native differential graph order identity atomicity and Undo; personal view remains candidate-only',async()=>{
 inspectPinnedUpstream(baseline,resolve('.reference/logseq'));
 const fixtureText=readFileSync('tests/fixtures/parity/rich-table-views/graph.json','utf8'),f=fixtureSchema.parse(JSON.parse(fixtureText));
 const validation=output(execFileSync(process.execPath,['tests/fixtures/parity/rich-editor-section/run-native.mjs'],{encoding:'utf8',windowsHide:true,timeout:300000,maxBuffer:8*1024*1024}));
 const{provenance}=z.object({provenance:z.object({engine:z.literal('pinned-shadow-native-worker'),commit:z.literal(sha),adapterSHA256:z.string(),compiledSHA256:z.string()})}).parse(validation);
 const executable=resolve('.reference/logseq/static/section-native-oracle.cjs'),hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
 expect(provenance.adapterSHA256).toBe(hash('tests/fixtures/parity/rich-editor-section/native_oracle.cljs'));expect(provenance.compiledSHA256).toBe(hash(executable));
 const native=z.strictObject({before:z.array(node),updated:z.array(node),undone:z.array(node),updateCommits:z.number(),undoCommits:z.number(),tokensPreserved:z.boolean()}).parse(output(execFileSync(process.execPath,[executable,Buffer.from(fixtureText).toString('base64')],{cwd:resolve('.reference/logseq'),encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:8*1024*1024})));
 const runtime=createEditorRuntime(':memory:');const run=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 const original=createRichTable({rows:3,columns:2,headers:'both'}),table={...original,content:original.content.map((r,i)=>({...r,content:r.content.map((c,j)=>({...c,content:[{type:'paragraph' as const,content:[{type:'text' as const,text:[['Head','Value'],['RowA','2'],['RowB','1']][i]![j]!}]}]}))}))};
 const sorted=sortRichTable(table,1,'number','asc').table;
 const document=(text:string)=>({type:'doc',schema:1,content:[text===f.root.title?table:sorted]});

 try{
  const page=(await run({kind:'page.create',title:f.page.title})).focus!,root=(await run({kind:'block.insert',parent:page,content:f.root.title,document:document(f.root.title)})).focus!,child=(await run({kind:'block.insert',parent:root,content:f.child.title})).focus!,sibling=(await run({kind:'block.insert',parent:page,content:f.sibling.title})).focus!;
  const ids=[page,root,child,sibling],idMap=new Map(ids.map((id,i)=>[id,Object.values(f)[i]!.uuid]));
  const normalized=(snapshot:EditorSnapshot)=>ids.map(id=>{const e=[...snapshot.pages,...snapshot.blocks].find(n=>n.uuid===id)!;return{uuid:idMap.get(id),kind:e.kind,content:e.content,children:snapshot.blocks.filter(b=>b.parent===id).sort((a,b)=>a.order.localeCompare(b.order)).map(b=>idMap.get(b.uuid)),...(e.kind==='block'?{parent:idMap.get(e.parent),page:idMap.get(e.page)}:{})};});
  const before=await runtime.read();expect(normalized(before)).toEqual(native.before);const personal=applyRichTableView(table,{...createRichTableView(),hiddenRows:[1],pinTop:true});expect(personal.rows).toEqual([0,2]);expect(await runtime.read()).toEqual(before);
  const changed=(await run({kind:'block.content.set',uuid:root,document:document(f.root.edited)})).snapshot;
  expect(documentToPlainText(parseRichDocument(changed.blocks.find(b=>b.uuid===root)!.document))).toBe(f.root.edited);expect(normalized(changed)).toEqual(native.updated);expect(changed.revision-before.revision).toBe(native.updateCommits);
  const undone=(await run({kind:'history.undo'})).snapshot;expect(normalized(undone)).toEqual(native.undone);expect(undone.revision-changed.revision).toBe(native.undoCommits);expect(native.tokensPreserved).toBe(true);
  for(const snapshot of [changed,undone])expect(snapshot.blocks.map(b=>[b.uuid,b.parent,b.page,b.order])).toEqual(before.blocks.map(b=>[b.uuid,b.parent,b.page,b.order]));
 }finally{await runtime.close();}
},360000);
