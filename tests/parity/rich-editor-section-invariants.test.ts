import {it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {z} from 'zod';
import {createGraphDatabase} from '../../packages/graph-db/src/index.js';
import {createOutliner} from '../../packages/outliner/src/index.js';
import {inspectPinnedUpstream} from '../../packages/compatibility-oracle/src/index.js';
import {baseline,sha} from '../support/harness.js';
const node=z.strictObject({uuid:z.uuid(),kind:z.enum(['page','block']),content:z.string(),children:z.array(z.uuid()),parent:z.uuid().optional(),page:z.uuid().optional()});
const result=z.strictObject({before:z.array(node),updated:z.array(node),undone:z.array(node),updateCommits:z.number().int(),undoCommits:z.number().int(),tokensPreserved:z.boolean()});
it('RES01-10 native semantic update and actual worker undo preserve graph identity membership order and atomic commits',async()=>{
 inspectPinnedUpstream(baseline,resolve('.reference/logseq'));
 const raw=execFileSync(process.execPath,['tests/fixtures/parity/rich-editor-section/run-native.mjs'],{encoding:'utf8',timeout:300000,windowsHide:true,maxBuffer:8*1024*1024});
 const response=z.strictObject({provenance:z.strictObject({engine:z.literal('pinned-shadow-native-worker'),commit:z.literal(sha),adapterSHA256:z.string().regex(/^[a-f0-9]{64}$/),compiledSHA256:z.string().regex(/^[a-f0-9]{64}$/)}),observables:result}).parse(JSON.parse(raw.trim().split(/\r?\n/).at(-1)!));
 const dir='tests/fixtures/parity/rich-editor-section';expect(response.provenance.adapterSHA256).toBe(createHash('sha256').update(readFileSync(`${dir}/native_oracle.cljs`)).digest('hex'));
 const fixture=z.object({page:z.object({uuid:z.uuid(),title:z.string()}),root:z.object({uuid:z.uuid(),title:z.string(),edited:z.string()}),child:z.object({uuid:z.uuid(),title:z.string()}),sibling:z.object({uuid:z.uuid(),title:z.string()})}).parse(JSON.parse(readFileSync(`${dir}/fixture.json`,'utf8')));
 const graph=createGraphDatabase({path:':memory:',uuid:{next:randomUUID},clock:{now:()=>20261104}}),outliner=createOutliner({graph,uuid:{next:randomUUID}});
 const service=outliner as unknown as {prepareComposition:(input:unknown)=>Promise<{commit:()=>Promise<void>}>};
 const snapshot=async()=>{const state=await outliner.snapshot();return Object.values(fixture).map(f=>{const n=state.node(f.uuid as never)!;return{uuid:n.uuid,kind:n.kind,content:n.content,children:state.children(n.uuid).map(c=>c.uuid),...(n.kind==='block'?{parent:n.parent,page:n.page}:{})};});};
 const tokens=async()=>{const state=await outliner.snapshot();return[fixture.root,fixture.child,fixture.sibling].map(f=>{const n=state.node(f.uuid as never);return n?.kind==='block'?n.order:undefined;});};
 try{
  await(await service.prepareComposition({operationId:randomUUID(),steps:[{kind:'page.create',uuid:fixture.page.uuid,content:fixture.page.title},...([['root','page'],['child','root'],['sibling','page']] as const).map(([key,parent])=>({kind:'block.insert',uuid:fixture[key].uuid,input:{content:fixture[key].title,position:{kind:'last-child',parent:fixture[parent].uuid}}}))],effects:[]})).commit();
  const before=await snapshot(),beforeTokens=await tokens();let commits=0;graph.subscribePostCommit(()=>{commits++;});
  await(await service.prepareComposition({operationId:randomUUID(),steps:[{kind:'block.update',uuid:fixture.root.uuid,content:fixture.root.edited}],effects:[]})).commit();const updated=await snapshot(),updateCommits=commits;expect(await tokens()).toEqual(beforeTokens);commits=0;
  await outliner.undo();const undone=await snapshot();expect(await tokens()).toEqual(beforeTokens);
  expect({before,updated,undone,updateCommits,undoCommits:commits,tokensPreserved:true}).toEqual(response.observables);expect(response.observables.updateCommits).toBe(1);expect(response.observables.undoCommits).toBe(1);expect(undone).toEqual(before);
 }finally{await graph.close();}
},360000);
