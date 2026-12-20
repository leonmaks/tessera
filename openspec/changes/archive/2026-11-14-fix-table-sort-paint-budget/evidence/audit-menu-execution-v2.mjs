import fs from 'node:fs';import assert from 'node:assert/strict';
const plan=JSON.parse(fs.readFileSync('openspec/changes/fix-table-sort-paint-budget/evidence/menu-prefix.json','utf8')),report=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const specs=[];function walk(suites){for(const suite of suites){specs.push(...suite.specs??[]);walk(suite.suites??[]);}}walk(report.suites);
assert.deepEqual(specs.map(s=>({title:s.title,file:s.file})),plan.prefix);assert.equal(report.config.workers,1);assert(report.config.projects.every(p=>p.retries===0));
const execution=[],unrun=[];let stopped=false;
for(const[index,spec]of specs.entries()){
 assert.equal(spec.tests.length,1);const t=spec.tests[0];assert(t.results.length<=1,'Retry/extra attempt');
 const r=t.results[0];if(r)assert.equal(r.retry,0);
 if(!r||r.status==='skipped'){stopped=true;unrun.push({index,title:spec.title,status:r?.status??'no-result'});continue;}
 assert(!stopped,'Execution after unrun/failure');assert(['passed','failed','timedOut','interrupted'].includes(r.status));assert(Number.isFinite(Date.parse(r.startTime)));assert(r.workerIndex>=0);
 execution.push({index,title:spec.title,status:r.status,startTime:r.startTime,duration:r.duration,workerIndex:r.workerIndex,retry:r.retry});if(r.status!=='passed')stopped=true;
}
assert(execution.length>0);for(let i=1;i<execution.length;i++)assert(Date.parse(execution[i].startTime)>=Date.parse(execution[i-1].startTime)+execution[i-1].duration-2,'Overlapping/out-of-order execution');
const value={status:'AUDIT_PASS',browserOutcome:execution.length===19&&execution.every(x=>x.status==='passed')?'PASS':'FAIL',execution,unrun,errors:report.errors,stats:report.stats};
fs.writeFileSync(process.argv[3],JSON.stringify(value,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({status:value.status,browserOutcome:value.browserOutcome,executed:execution.length,unrun:unrun.length}));
