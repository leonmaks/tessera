import fs from 'node:fs';
import readline from 'node:readline';
const root='openspec/changes/fix-table-sort-paint-budget/evidence/profile-v2';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const lines=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(JSON.parse);
const a=read(root+'/analysis.json'), base=root+'/observers/'+a.observation.observations[0].directory;
const p=read(base+'/sort-cpu.json').profile, nodes=new Map(p.nodes.map(n=>[n.id,n])), parents=new Map();
for(const n of p.nodes)for(const child of n.children??[])parents.set(child,n.id);
const intervals=a.intervals.map(i=>({...i,correctedInclusive:{},timeline:[]}));
let time=p.startTime;
for(let j=0;j<p.samples.length;j++){
 const previous=time;time+=p.timeDeltas[j];
 for(const i of intervals){const weight=(Math.min(time,i.end)-Math.max(previous,i.start))/1000;if(weight<=0)continue;
  const ids=new Set(),frames=new Set();let id=p.samples[j];
  while(id!==undefined&&!ids.has(id)){ids.add(id);const frame=JSON.stringify(nodes.get(id).callFrame);if(!frames.has(frame)){frames.add(frame);i.correctedInclusive[frame]=(i.correctedInclusive[frame]??0)+weight;}id=parents.get(id);}
 }
}
for await(const line of readline.createInterface({input:fs.createReadStream(base+'/sort-timeline.jsonl'),crlfDelay:Infinity})){
 const e=JSON.parse(line);if(e.ph!=='X'||!['Layout','Paint','PrePaint','UpdateLayoutTree','EventDispatch','FunctionCall','TimerFire'].includes(e.name))continue;
 for(const i of intervals){if(!i.measured||i.value<=300||e.pid!==i.pid||e.tid!==i.tid||e.ts>=i.end||e.ts+(e.dur??0)<=i.start)continue;i.timeline.push({...e,relativeMs:(e.ts-i.start)/1000,durationMs:(e.dur??0)/1000});}
}
const native=lines(root+'/commit.jsonl'), valid=native.filter(n=>Number.isFinite(n.commitHeadroomBytes)), nearest=at=>valid.reduce((b,n)=>Math.abs(Date.parse(n.at)-at)<Math.abs(Date.parse(b.at)-at)?n:b,valid[0]);
const stackTop=i=>Object.entries(i.correctedInclusive).sort((a,b)=>b[1]-a[1]).slice(0,35).map(([frame,ms])=>({...JSON.parse(frame),ms}));
const events=lines(base+'/events.jsonl');
const result={kind:'Supplement: no rerun; corrected per-callframe inclusive sampling and late complete trace analysis',at:new Date().toISOString(),originalObservationRemains:a.observation,collector:events.filter(e=>['capture-start','capture-end','tracing-complete','observer-exit'].includes(e.event)),
 commit:{count:native.length,valid:valid.length,minHeadroomBytes:Math.min(...valid.map(n=>n.commitHeadroomBytes)),maxGapMs:Math.max(...valid.slice(1).map((n,j)=>Date.parse(n.at)-Date.parse(valid[j].at)))},
 slow:intervals.filter(i=>i.measured&&i.value>300).map(i=>({ordinal:i.ordinal,value:i.value,start:i.start,end:i.end,pid:i.pid,tid:i.tid,nativeStart:i.nativeStart,nativeEnd:i.nativeEnd,nativeNearest:nearest((i.nativeStart+i.nativeEnd)/2),timeline:i.timeline,correctedInclusive:stackTop(i)})),
 limits:['Original export-timeout FAIL and browser budget FAIL are unchanged. Late timeline has independent tracingComplete(dataLossOccurred=false), not on-time capture success.','Initial analysis.json inclusive totals count recursive frames repeatedly; correctedInclusive here counts each distinct callFrame at most once per sample. Nested categories still overlap.','Native samples are periodic and cannot exclude sub-sample pressure or prove renderer-specific memory causation.','Instrumentation and isolated graph differ from original full88 invocation. No candidate fix or acceptance.']};
fs.writeFileSync(root+'/supplement.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({commit:result.commit,slow:result.slow.map(i=>({ordinal:i.ordinal,ms:i.value,headroom:i.nativeNearest.commitHeadroomBytes,layout:i.timeline.filter(e=>e.name==='Layout'),longEvents:i.timeline.filter(e=>e.durationMs>20)}))},null,2));
