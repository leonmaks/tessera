import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { planProjectJournal } = await import(pathToFileURL(resolve('packages/domain/src/index.ts')).href);
const { executePageCreate } = await import(pathToFileURL(resolve('packages/graph-worker/src/portable-page-runtime.ts')).href);
const id = n => `26000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const page = (n,title,extra={}) => ({uuid:id(n), attributes:{':outliner/kind':['page'], ':outliner/content':[title], ...extra}});
const project = title => ({kind:'project.create',operationId:id(99),uuid:id(1),name:title,nodeKind:'project'});
const event = title => ({kind:'event.create',operationId:id(99),uuid:id(3),eventKind:'note',recordingDate:'2031-03-19',displayTitle:title,notesRoot:id(4),body:id(5)});
const context = entities => ({revision:7,entities,order:{between:()=> 'b'}, titles:{equal:(left,right)=> left.localeCompare(right,undefined,{sensitivity:'accent'})===0}});
let checks=0;
for (const [stored,requested] of [['Σ','ς'],['Café','Cafe\u0301']]) {
  let writes=0;
  const resolved=await executePageCreate(requested,{pages:async()=> [{uuid:id(2),content:stored}],createPage:async()=> {writes++; throw Error('unexpected write');}});
  assert.deepEqual(resolved,{focus:id(2),created:false}); assert.equal(writes,0);
  const ctx=context([page(2,stored),page(6,`${stored} (2)`)]);
  assert.throws(()=>planProjectJournal(project(requested),ctx),/PAGE_TITLE_COLLISION/);
  const plan=planProjectJournal(event(requested),ctx);
  assert.equal(plan.steps.find(step=>step.kind==='page.create').content,`${requested} (3)`);
  assert.ok(plan.effects.some(e=> e.kind==='fact.set' && e.entity===id(3) && e.attribute.endsWith('000000000009') && e.value===requested));
  assert.equal(plan.baseRevision,7); checks+=5;
}
const ctx=context([page(2,'Different')]);
let called=0;
assert.throws(()=>planProjectJournal(project('New'),{...ctx,titles:{equal:(left,right)=> {assert.equal(left,'Different'); assert.equal(right,'New'); called++; return true;}}}),/PAGE_TITLE_COLLISION/);
assert.equal(called,1); checks++;
assert.equal(planProjectJournal(project('Different'),{...ctx,titles:{equal:()=>false}}).steps[0].content,'Different'); checks++;
for (const titles of [undefined,{equal:1}]) {assert.throws(()=>planProjectJournal(project('New'),{...ctx,titles}),/INVALID_PLANNING_CONTEXT/); checks++;}
for (const value of [undefined,'yes',1,null,{}]) {assert.throws(()=>planProjectJournal(project('New'),{...ctx,titles:{equal:()=>value}}),/INVALID_TITLE_COMPARISON/); checks++;}
const partition=context([page(2,'New',{':journal/date':['2031-03-19']}),page(6,'New',{':outliner/deleted':[true]})]);
assert.equal(planProjectJournal(project('New'),partition).steps[0].content,'New'); checks++;
console.log(JSON.stringify({status:'PASS',checks,actualExistingLookup:'read-only executePageCreate',namespace:'both Unicode pairs plus occupied suffix2 choose3',port:'supplied comparison is sole authority; callable and boolean validation',partition:'journal days and deleted pages excluded'},null,2));
