import fs from 'node:fs';
import readline from 'node:readline';
import assert from 'node:assert/strict';
const root=process.argv[2];assert(root);
const json=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const rows=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(JSON.parse);
const observation=json(root+'/observation.json'),base=root+'/observers/'+observation.observations[0].directory;
const metrics=rows(base+'/events.jsonl').filter(e=>e.event==='sort-measurement');
const marks=new Map(),metadata=[];
for await(const line of readline.createInterface({input:fs.createReadStream(base+'/sort-timeline.jsonl'),crlfDelay:Infinity})){
 const e=JSON.parse(line);if(/^sort-profile-\d+$/.test(e.name)){const ordinal=Number(e.name.slice(13));const a=marks.get(ordinal)??[];a.push(e);marks.set(ordinal,a);}
 if(['process_name','thread_name'].includes(e.name))metadata.push(e);
}
const intervals=metrics.map(m=>{const a=marks.get(m.ordinal);assert(a?.length);const start=Math.min(...a.map(e=>e.ts)),end=Math.max(...a.map(e=>e.ts+(e.dur??0)));assert(Math.abs((end-start)/1000-m.value)<0.1);return{...m,traceStart:start,traceEnd:end,pid:a[0].pid,tid:a[0].tid,byName:{},render:[],topEvents:[],self:{},inclusive:{}};});
assert.equal(intervals.length,120);
for await(const line of readline.createInterface({input:fs.createReadStream(base+'/sort-timeline.jsonl'),crlfDelay:Infinity})){
 const e=JSON.parse(line);if(e.ph!=='X'||!e.dur)continue;
 for(const i of intervals){if(e.pid!==i.pid||e.tid!==i.tid)continue;const start=Math.max(e.ts,i.traceStart),end=Math.min(e.ts+e.dur,i.traceEnd);if(end<=start)continue;(i.byName[e.name]??=[]).push([start,end]);if(['Layout','PrePaint','Paint','UpdateLayoutTree'].includes(e.name))i.render.push([start,end]);if(end-start>10000)i.topEvents.push({name:e.name,relativeMs:(e.ts-i.traceStart)/1000,durationMs:e.dur/1000,threadDurationMs:e.tdur/1000,args:e.args});}
}
const union=a=>{let total=0,end=-Infinity;for(const[s,e]of a.sort((a,b)=>a[0]-b[0])){total+=Math.max(0,e-Math.max(s,end));end=Math.max(end,e);}return total/1000;};
const p=json(base+'/sort-cpu.json').profile,nodes=new Map(p.nodes.map(n=>[n.id,n])),parents=new Map();for(const n of p.nodes)for(const child of n.children??[])parents.set(child,n.id);
const key=id=>JSON.stringify(nodes.get(id).callFrame);let time=p.startTime;
for(let j=0;j<p.samples.length;j++){const previous=time;time+=p.timeDeltas[j];for(const i of intervals){const weight=(Math.min(time,i.traceEnd)-Math.max(previous,i.traceStart))/1000;if(weight<=0)continue;let id=p.samples[j],frame=key(id);i.self[frame]=(i.self[frame]??0)+weight;const visited=new Set(),frames=new Set();while(id!==undefined&&!visited.has(id)){visited.add(id);frame=key(id);if(!frames.has(frame)){frames.add(frame);i.inclusive[frame]=(i.inclusive[frame]??0)+weight;}id=parents.get(id);}}}
const top=counts=>Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,30).map(([key,ms])=>({...JSON.parse(key),ms}));
const native=rows(root+'/commit.jsonl'),valid=native.filter(e=>Number.isFinite(e.commitHeadroomBytes));
const output={kind:'Isolated diagnostic renderer localization; not acceptance',observation,metadata,native:{samples:native.length,valid:valid.length,minHeadroomBytes:Math.min(...valid.map(e=>e.commitHeadroomBytes)),minPhysicalBytes:Math.min(...valid.map(e=>e.physicalAvailableBytes))},intervals:intervals.map(i=>({ordinal:i.ordinal,value:i.value,measured:i.ordinal>=20,pid:i.pid,tid:i.tid,traceStart:i.traceStart,traceEnd:i.traceEnd,renderUnionMs:union(i.render),durationsByName:Object.fromEntries(Object.entries(i.byName).map(([k,v])=>[k,union(v)])),topEvents:i.topEvents,self:top(i.self),inclusive:top(i.inclusive)})),limits:['Different initial history than R8; cannot prove the exact historical outlier cause.','Instrumentation affects performance; native benchmark failures remain failures.','Rendering categories unioned to avoid nested double counting; other categories overlap. CPU sampling estimates clipped weighted intervals and deduplicates recursive frames.','Periodic host memory samples cannot exclude short pressure or prove process-specific causation.']};
fs.writeFileSync(root+'/renderer-analysis.json',JSON.stringify(output,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({complete:observation.complete,native:output.native,slow:output.intervals.filter(i=>i.measured&&i.value>300),largest:[...output.intervals.filter(i=>i.measured)].sort((a,b)=>b.value-a.value).slice(0,3)},null,2));
