import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='openspec/changes/fix-cem01-navigation-startup/evidence/first-navigation-v5';
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const rows=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(JSON.parse);
const suites=s=>s.flatMap(x=>[...(x.specs??[]).flatMap(spec=>spec.tests.map(test=>({title:spec.title,test}))),...suites(x.suites??[])]);
const results=[];
for(let ordinal=1;ordinal<=3;ordinal++){
  const dir=root+'/run-'+ordinal,receipt=json(dir+'/receipt.json'),target=json(dir+'/target.json');
  assert.equal(receipt.bddExit,0);assert.equal(receipt.targetExit,0);assert.equal(receipt.observationAfterTargetExit,0);
  const cases=suites(target.suites);assert.equal(cases.length,1);assert.equal(cases[0].title,'CEM01 complete compact groups at 360px');
  const test=cases[0].test;assert.equal(test.timeout,30000);assert.equal(test.results.length,1);assert.equal(test.results[0].status,'passed');assert.equal(test.results[0].retry,0);assert.equal(target.errors.length,0);
  const unit=fs.readdirSync(dir).filter(n=>/^table-view-coordinate-options-.*\.json$/.test(n)).map(n=>{const r=json(dir+'/'+n);assert.equal(r.numPassedTests,2);assert.equal(r.numFailedTests,0);assert.equal(r.numPendingTests,0);return{file:n,cases:r.testResults.flatMap(t=>t.assertionResults.map(a=>({name:a.fullName,status:a.status,durationMs:a.duration})))}});assert.equal(unit.length,2);
  const samples=rows(dir+'/commit.jsonl'),valid=samples.filter(s=>s.api==='psapi!GetPerformanceInfo');assert.equal(valid.length,samples.length);
  const gaps=samples.slice(1).map((s,i)=>Date.parse(s.at)-Date.parse(samples[i].at));
  const page=[];
  for(const folder of fs.readdirSync(dir+'/observers')){
    const base=dir+'/observers/'+folder,events=rows(base+'/events.jsonl');
    if(!events.some(e=>e.event==='goto-start'))continue;
    const profile=json(base+'/first-navigation-cpu.json').profile,trace=rows(base+'/first-navigation-browser-trace.jsonl');
    const names=new Map();for(const event of trace)names.set(event.name,(names.get(event.name)??0)+1);
    const counts=new Map();for(const id of profile.samples)counts.set(id,(counts.get(id)??0)+1);
    const nodes=new Map(profile.nodes.map(n=>[n.id,n]));
    page.push({directory:folder,profileDurationMs:(profile.endTime-profile.startTime)/1000,samples:profile.samples.length,profileStartTime:profile.startTime,profileEndTime:profile.endTime,firstNavigationEvents:events.filter(e=>['first-navigation-observer-ready','goto-start','goto-resolved','goto-rejected','first-profile-capture-start','first-profile-saved','first-profile-capture-end','goto-observer-return'].includes(e.event)),traceEvents:trace.length,traceProfileEventCounts:Object.fromEntries([...names].filter(([name])=>/profile/i.test(name))),processMetadata:trace.filter(e=>e.name==='process_name').map(e=>({pid:e.pid,...e.args})),topCpuSamples:[...counts].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([id,count])=>({count,...nodes.get(id).callFrame}))});
  }
  assert.equal(page.length,1);
  results.push({attempt:ordinal,targetDurationMs:test.results[0].duration,timeout:30000,retry:0,unit,resources:{samples:samples.length,errors:samples.length-valid.length,first:samples[0].at,last:samples.at(-1).at,maxGapMs:Math.max(...gaps),minimumCommitHeadroomBytes:Math.min(...valid.map(s=>s.commitHeadroomBytes)),maximumCommitBytes:Math.max(...valid.map(s=>s.commitBytes)),commitLimitsBytes:[...new Set(valid.map(s=>s.commitLimitBytes))],minimumPhysicalAvailableBytes:Math.min(...valid.map(s=>s.physicalAvailableBytes))},page});
}
const result={kind:'Finite first-navigation diagnostic; not repair or phase acceptance',historicalCause:'UNRESOLVED',firstNavigationFailureReproduced:false,sourceChanges:0,testOrBudgetChanges:0,bddScenariosPassed:6,bddChildUnitCasesPassed:12,targetCasesPassed:3,observationContract:'First profile preserved before second navigation; native commit samples and complete unclipped browser trace verified',limits:['Diagnostic instrumentation can change timing','No failing first navigation observed; contemporaneous healthy profiles do not explain historical timeout','Original PowerShell OOM and prior CEM10 timeout remain unexplained','CommitPeak is since boot, not an attribution to the historical test','No implementation PRE, source repair, full acceptance, POST or archive eligibility'],results};
fs.writeFileSync(root+'/analysis.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({historicalCause:result.historicalCause,results:results.map(r=>({attempt:r.attempt,targetDurationMs:r.targetDurationMs,...r.resources,cpuDurationMs:r.page[0].profileDurationMs,traceEvents:r.page[0].traceEvents}))},null,2));
