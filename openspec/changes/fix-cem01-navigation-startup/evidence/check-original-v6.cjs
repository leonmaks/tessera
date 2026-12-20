const fs=require('node:fs'),path=require('node:path');
const {assessNavigation}=require('./check-observation-v5.cjs');
const root=process.argv[2],parse=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const rows=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(JSON.parse);
const samples=rows(path.join(root,'commit.jsonl')),pages=[];
for(const dir of fs.readdirSync(path.join(root,'observers'),{withFileTypes:true}).filter(d=>d.isDirectory())){
 const base=path.join(root,'observers',dir.name),events=rows(path.join(base,'events.jsonl'));
 if(!events.some(e=>e.event==='goto-start'))continue;
 let profile;try{profile=parse(path.join(base,'first-navigation-cpu.json')).profile;}catch{}
 const start=events.find(e=>e.event==='goto-start'&&e.ordinal===1),end=events.find(e=>e.event==='goto-observer-return'&&e.ordinal===1);
 const before=samples.filter(s=>s.api==='psapi!GetPerformanceInfo'&&Date.parse(s.at)<=Date.parse(start.at)).at(-1);
 const after=end&&samples.find(s=>s.api==='psapi!GetPerformanceInfo'&&Date.parse(s.at)>=Date.parse(end.at));
 const window=before&&after?samples.filter(s=>Date.parse(s.at)>=Date.parse(before.at)&&Date.parse(s.at)<=Date.parse(after.at)):[];
 const trace=path.join(base,'first-navigation-browser-trace.jsonl');
 pages.push({directory:dir.name,profileComplete:assessNavigation(events,profile,fs.existsSync(trace)&&fs.statSync(trace).size>0),samplerCoversFirstNavigation:!!before&&!!after&&Date.parse(start.at)-Date.parse(before.at)<=5000&&Date.parse(after.at)-Date.parse(end.at)<=5000&&window.every(s=>s.api==='psapi!GetPerformanceInfo'),sampleCount:window.length,start:start.at,end:end?.at});
}
const result={kind:'First-page observation coverage; not test/repair acceptance',at:new Date().toISOString(),pages,complete:pages.length===1&&pages[0].profileComplete&&pages[0].samplerCoversFirstNavigation};
fs.writeFileSync(path.join(root,'observation.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));process.exitCode=result.complete?0:1;
