const fs=require('node:fs'),path=require('node:path');
const root=process.argv[2],json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),rows=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(JSON.parse);
const observations=[];
for(const dir of fs.readdirSync(root+'/observers',{withFileTypes:true}).filter(d=>d.isDirectory())){
 const base=root+'/observers/'+dir.name,events=rows(base+'/events.jsonl');if(!events.some(e=>e.event==='ready'))continue;
 const measurements=events.filter(e=>e.event==='sort-measurement'),end=events.find(e=>e.event==='capture-end'),traceComplete=events.find(e=>e.event==='tracing-complete'),exit=events.find(e=>e.event==='observer-exit');
 let cpu,trace=[];try{cpu=json(base+'/sort-cpu.json').profile;trace=rows(base+'/sort-timeline.jsonl');}catch{}
 const names=new Set(trace.map(e=>e.name));
 const measuredStart=Math.min(...measurements.map(m=>m.timeOrigin+m.start)),measuredEnd=Math.max(...measurements.map(m=>m.timeOrigin+m.end));
 const marks=trace.filter(e=>/^sort-profile-\d+$/.test(e.name)),markStart=Math.min(...marks.map(e=>e.ts)),markEnd=Math.max(...marks.map(e=>e.ts+(e.dur??0)));
 observations.push({directory:dir.name,measurements:measurements.length,measuredStart,measuredEnd,cpuSamples:cpu?.samples?.length??0,traceEvents:trace.length,all120Marks:Array.from({length:120},(_,i)=>names.has('sort-profile-'+i)).every(Boolean),cpuCoversMarks:!!cpu&&cpu.startTime<=markStart&&cpu.endTime>=markEnd,complete:measurements.length===120&&new Set(measurements.map(m=>m.ordinal)).size===120&&measurements.every(m=>m.counterfactual==='.rich-block tr{isolation:auto!important}'&&m.cells===5000&&JSON.stringify(m.rowIsolation)==='["auto"]'&&m.done&&Math.abs((m.end-m.start)-m.value)<0.001)&&!!cpu?.samples?.length&&!!trace.length&&end?.traceDropped===0&&end?.reason==='all120-original-measurements'&&end.outcomes.every(o=>o.status==='fulfilled')&&traceComplete?.dataLossOccurred===false&&traceComplete?.traceDropped===0&&traceComplete?.traceBytes===fs.statSync(base+'/sort-timeline.jsonl').size&&exit?.dropped===0&&!events.some(e=>/incomplete|error/i.test(e.event))});
}
const samples=rows(root+'/commit.jsonl'),valid=samples.filter(s=>s.api==='psapi!GetPerformanceInfo'&&s.commitBytes>0&&s.commitLimitBytes>=s.commitBytes);
const first=observations[0],before=first&&valid.filter(s=>Date.parse(s.at)<=first.measuredStart).at(-1),after=first&&valid.find(s=>Date.parse(s.at)>=first.measuredEnd);
const nativeBracketsMeasurements=!!before&&!!after&&first.measuredStart-Date.parse(before.at)<5000&&Date.parse(after.at)-first.measuredEnd<5000;
const result={kind:'Diagnostic completeness only; benchmark result remains independent',at:new Date().toISOString(),observations,samples:samples.length,invalidSamples:samples.length-valid.length,nativeBracketsMeasurements,complete:observations.length===1&&first.complete&&first.all120Marks&&first.cpuCoversMarks&&valid.length===samples.length&&nativeBracketsMeasurements};
fs.writeFileSync(root+'/observation.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));process.exitCode=result.complete?0:1;
