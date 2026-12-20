import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='openspec/changes/fix-cem01-navigation-startup/evidence/original-v9';
const json=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const rows=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(JSON.parse);
const suites=items=>items.flatMap(s=>[...(s.specs??[]).flatMap(spec=>spec.tests.map(test=>({title:spec.title,test}))),...suites(s.suites??[])]);
const receipt=json(root+'/receipt.json'), report=json(root+'/browser.json'), observation=json(root+'/observation.json');
const cases=suites(report.suites);
assert.equal(cases.length,88,'Original three-file selection');
assert.equal(cases[0].title,'CEM01 complete compact groups at 360px');
assert.equal(cases[0].test.timeout,30000);
assert.equal(cases[0].test.results.length,1);
assert.equal(cases[0].test.results[0].retry,0);
assert.equal(observation.pages.length,1);
const directory=observation.pages[0].directory, base=root+'/observers/'+directory;
const events=rows(base+'/events.jsonl'), trace=rows(base+'/first-navigation-browser-trace.jsonl');
const profile=json(base+'/first-navigation-cpu.json').profile;
const start=events.find(e=>e.event==='goto-start'&&e.ordinal===1);
const end=events.find(e=>['goto-resolved','goto-rejected'].includes(e.event)&&e.ordinal===1);
const returned=events.find(e=>e.event==='goto-observer-return'&&e.ordinal===1);
const samples=rows(root+'/commit.jsonl');
const valid=samples.filter(s=>s.api==='psapi!GetPerformanceInfo');
const before=valid.filter(s=>Date.parse(s.at)<=Date.parse(start.at)).at(-1);
const after=valid.find(s=>Date.parse(s.at)>=Date.parse(end.at));
assert(before&&after,'Samples bracket first native goto');
const window=valid.filter(s=>Date.parse(s.at)>=Date.parse(before.at)&&Date.parse(s.at)<=Date.parse(after.at));
const profileCounts=new Map();
for(const id of profile.samples)profileCounts.set(id,(profileCounts.get(id)??0)+1);
const nodes=new Map(profile.nodes.map(n=>[n.id,n]));
const nav=trace.find(e=>e.name==='navigationStart'&&e.args?.data?.documentLoaderURL==='http://127.0.0.1:4180/');
assert(nav,'First document trace navigationStart');
const internal=trace.find(e=>e.name==='Profile'&&e.args?.data?.source==='Internal'&&e.pid===nav.pid);
const traceCounts=new Map();for(const e of trace)traceCounts.set(e.name,(traceCounts.get(e.name)??0)+1);
const outcomeCounts={};for(const c of cases)for(const r of c.test.results)outcomeCounts[r.status]=(outcomeCounts[r.status]??0)+1;
const firstEvents=events.filter(e=>Date.parse(e.at)>=Date.parse(start.at)&&Date.parse(e.at)<=Date.parse(returned.at));
const result={
  kind:'Original-command diagnostic analysis; no source repair or phase acceptance',
  generatedAt:new Date().toISOString(),historicalCause:'UNRESOLVED',
  receiptStatus:receipt.status,firstNavigationFailureReproduced:end.event==='goto-rejected',
  commandGapMs:Date.parse(receipt.browserStarted)-Date.parse(receipt.bddFinished),
  historicalRecordedGapMs:50.9601,
  commandGapCaveat:'Wall-clock launcher timestamps; V9 includes an in-process fresh-sample check. Sub-millisecond precision is truncated here; original host/cache/process scheduling is not recreated.',
  checks:{bddExit:receipt.bddExit,browserExit:receipt.browserExit,observationExit:receipt.observationExit,observationComplete:observation.complete,totalSelected:cases.length,outcomeCounts,errors:report.errors,configRetries:report.config?.projects?.map(p=>({name:p.name,retries:p.retries})),repeatedOrRetriedCases:cases.filter(c=>c.test.results.length!==1||c.test.results.some(r=>r.retry!==0)).map(c=>c.title)},
  firstCase:{title:cases[0].title,timeout:cases[0].test.timeout,result:cases[0].test.results[0]},
  navigation:{directory,start:start.at,settled:end.at,settlement:end.event,durationMs:end.ms-start.ms,observerReturn:returned.at,observerTailMs:returned.ms-end.ms,documentTraceStart:nav.ts,rendererPid:nav.pid,standaloneProfileStart:profile.startTime,standaloneProfileEnd:profile.endTime,standaloneProfileDurationMs:(profile.endTime-profile.startTime)/1000,standaloneProfileStartMinusNavigationStartMs:(profile.startTime-nav.ts)/1000,internalProfileStart:internal?.args.data.startTime,internalProfileStartMinusNavigationStartMs:internal?(internal.args.data.startTime-nav.ts)/1000:null,profileSamples:profile.samples.length,traceEvents:trace.length,traceProfileCounts:Object.fromEntries([...traceCounts].filter(([name])=>/profile/i.test(name))),firstNavigationEvents:events.filter(e=>/^(goto-|first-)/.test(e.event)),errorsOrFailures:firstEvents.filter(e=>/exception|fail|error|crash/i.test(e.event)),responseStatuses:firstEvents.filter(e=>e.event==='response').map(e=>({id:e.id,status:e.status,url:e.url})),lifecycle:firstEvents.filter(e=>e.event==='Page.lifecycleEvent'),topSampleCounts:[...profileCounts].sort((a,b)=>b[1]-a[1]).slice(0,15).map(([id,count])=>({count,...nodes.get(id).callFrame}))},
  commit:{totalSamples:samples.length,invalidSamples:samples.length-valid.length,maxSampleGapMs:Math.max(...valid.slice(1).map((s,i)=>Date.parse(s.at)-Date.parse(valid[i].at))),wholeObservedWindow:{first:valid[0].at,last:valid.at(-1).at,minimumHeadroomBytes:Math.min(...valid.map(s=>s.commitHeadroomBytes)),maximumCommitBytes:Math.max(...valid.map(s=>s.commitBytes)),limitsBytes:[...new Set(valid.map(s=>s.commitLimitBytes))]},navigationBracket:{before,after,count:window.length,minimumHeadroomBytes:Math.min(...window.map(s=>s.commitHeadroomBytes)),maximumCommitBytes:Math.max(...window.map(s=>s.commitBytes)),samples:window}},
  limits:['Operator confirms C: space cleanup and npm-cache-only cleanup after original failure; historical host state is not recreated.','Original npm cache bytes and precise cleanup command/time are unavailable; no installed-dependency corruption is established.','Standalone Inspector CPU capture starts after trace navigationStart; Internal trace profile starts earlier. Do not claim standalone coverage of every instant.','Profiler/observer/native sampler change timing; successful diagnostic is not an intervention proving a repair.','Commit sampling cannot rule out inter-sample excursions or attribute historical memory pressure to renderer/Vite.','The 300-second sampler covers first navigation, not the entire full browser suite.','Historical PowerShell OOM, CEM01 and prior predecessor CEM10 remain unresolved.','No production source/test/timeout/retry/budget change, PRE, POST, phase completion or archive eligibility.']
};
fs.writeFileSync(root+'/analysis.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:result.receiptStatus,checks:result.checks,gapMs:result.commandGapMs,navigationMs:result.navigation.durationMs,commitHeadroomBytes:result.commit.navigationBracket.minimumHeadroomBytes,profileStartsAfterNavMs:result.navigation.standaloneProfileStartMinusNavigationStartMs},null,2));
