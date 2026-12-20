import fs from 'node:fs';
import readline from 'node:readline';
import assert from 'node:assert/strict';
const root=process.argv[2];
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const rows=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(JSON.parse);
const observation=json(root+'/observation.json');assert.equal(observation.observations.length,1);
const base=root+'/observers/'+observation.observations[0].directory,events=rows(base+'/events.jsonl'),profile=json(base+'/sort-cpu.json').profile;
const measurements=events.filter(e=>e.event==='sort-measurement');
const marks=new Map();let traceCount=0;const metadata=[];
for await(const line of readline.createInterface({input:fs.createReadStream(base+'/sort-timeline.jsonl'),crlfDelay:Infinity})){
 const e=JSON.parse(line);traceCount++;
 if(/^sort-profile-\d+$/.test(e.name)){const index=Number(e.name.slice('sort-profile-'.length));const list=marks.get(index)??[];list.push(e);marks.set(index,list);}
 if(e.name==='process_name'||e.name==='thread_name')metadata.push(e);
}
const intervals=measurements.map(m=>{
 const events=marks.get(m.ordinal)??[];const start=Math.min(...events.map(e=>e.ts)),end=Math.max(...events.map(e=>e.ts+(e.dur??0)));
 assert(Number.isFinite(start)&&Number.isFinite(end)&&end>=start);assert(Math.abs((end-start)/1000-m.value)<0.1,'Timeline measurement duration '+m.ordinal);
 return{ordinal:m.ordinal,measured:m.ordinal>=20,value:m.value,start,end,pid:events[0].pid,tid:events[0].tid,nativeStart:m.timeOrigin+m.start,nativeEnd:m.timeOrigin+m.end,durations:{},cpuSelf:{},cpuInclusive:{}};
});
assert.equal(intervals.length,120);
for await(const line of readline.createInterface({input:fs.createReadStream(base+'/sort-timeline.jsonl'),crlfDelay:Infinity})){
 const e=JSON.parse(line);if(e.ph!=='X'||!e.dur)continue;
 for(const i of intervals){if(e.pid!==i.pid||e.tid!==i.tid||e.ts>=i.end||e.ts+e.dur<=i.start)continue;const duration=(Math.min(i.end,e.ts+e.dur)-Math.max(i.start,e.ts))/1000;i.durations[e.name]=(i.durations[e.name]??0)+duration;}
}
const nodes=new Map(profile.nodes.map(n=>[n.id,n])),parents=new Map();for(const n of profile.nodes)for(const child of n.children??[])parents.set(child,n.id);
const frame=id=>{const f=nodes.get(id).callFrame;return JSON.stringify({name:f.functionName,url:f.url,line:f.lineNumber,column:f.columnNumber});};
let time=profile.startTime;
for(let sample=0;sample<profile.samples.length;sample++){
 const delta=profile.timeDeltas[sample],previous=time;time+=delta;
 for(const i of intervals){const weight=(Math.min(time,i.end)-Math.max(previous,i.start))/1000;if(weight<=0)continue;let id=profile.samples[sample],key=frame(id);i.cpuSelf[key]=(i.cpuSelf[key]??0)+weight;const frames=new Set(),seen=new Set();while(id!==undefined&&!seen.has(id)){seen.add(id);key=frame(id);if(!frames.has(key)){frames.add(key);i.cpuInclusive[key]=(i.cpuInclusive[key]??0)+weight;}id=parents.get(id);}}
}
const top=(counts,limit=18)=>Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,limit).map(([frame,ms])=>({...JSON.parse(frame),ms}));
const aggregate=selected=>{const self={},inclusive={},durations={};for(const i of selected){for(const[k,v]of Object.entries(i.cpuSelf))self[k]=(self[k]??0)+v;for(const[k,v]of Object.entries(i.cpuInclusive))inclusive[k]=(inclusive[k]??0)+v;for(const[k,v]of Object.entries(i.durations))durations[k]=(durations[k]??0)+v;}return{count:selected.length,measurementTotalMs:selected.reduce((sum,i)=>sum+i.value,0),durations:Object.fromEntries(Object.entries(durations).sort((a,b)=>b[1]-a[1])),topSelf:top(self,30),topInclusive:top(inclusive,30)};};
const measured=intervals.filter(i=>i.measured),slow=measured.filter(i=>i.value>300);
const result={kind:'Instrumented original benchmark causal localization; not acceptance',at:new Date().toISOString(),receipt:json(root+'/receipt.json'),observation,traceCount,cpuSamples:profile.samples.length,profileStart:profile.startTime,profileEnd:profile.endTime,metadata,measured:aggregate(measured),overBudget:aggregate(slow),fast:aggregate(measured.filter(i=>i.value<=300)),intervals:intervals.map(i=>({...i,cpuSelf:top(i.cpuSelf),cpuInclusive:top(i.cpuInclusive)})),limits:['Instrumented isolated fresh-graph run differs from full88 historical invocation.','Timeline duration totals include overlapping nested events and cannot be added as disjoint work.','CPU sample weights are sampling estimates over clipped intervals, not exact function execution times.','Commit/process attribution requires separately aligned native samples; no host cause follows from these totals.']};
fs.writeFileSync(root+'/analysis.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({receipt:result.receipt,complete:observation.complete,traceCount,cpuSamples:result.cpuSamples,measuredCount:measured.length,max:Math.max(...measured.map(i=>i.value)),overBudget:slow.length,measured:result.measured,slow:result.overBudget},null,2));
