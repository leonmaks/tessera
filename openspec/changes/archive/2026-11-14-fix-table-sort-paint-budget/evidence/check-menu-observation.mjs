import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=process.argv[2],probe=process.argv.includes('--probe'),dir=probe?root:path.join(root,'observers');
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.jsonl'));assert(files.length>0);
const groups=files.map(file=>({file,events:fs.readFileSync(path.join(dir,file),'utf8').trim().split('\n').map(JSON.parse)}));
for(const g of groups){assert.equal(g.events[0].kind,'start',g.file);const end=g.events.at(-1);assert.equal(end.kind,'end',g.file);assert.equal(end.code,0,g.file);assert.equal(end.dropped,0,g.file);assert.equal(end.writeError,undefined,g.file);}
const workers=groups.filter(g=>g.events.some(e=>e.kind==='graph-observer-ready'));assert(workers.length>0);
const all=groups.flatMap(g=>g.events),incoming=all.filter(e=>e.kind==='worker-receive'&&!e.close);assert(incoming.length>0);
for(const event of incoming){for(const kind of ['worker-send','worker-return','worker-reply'])assert(all.some(e=>e.kind===kind&&e.id===event.id),'Missing '+kind+' '+event.id);}
assert(all.some(e=>e.kind==='sqlite-exec'&&e.verb==='COMMIT'));assert(all.some(e=>e.kind==='fetch-headers'));assert(all.some(e=>e.kind==='http-finish'));
if(!probe){const receipt=JSON.parse(fs.readFileSync(path.join(root,'receipt.json'),'utf8').replace(/^\uFEFF/,'')),samples=fs.readFileSync(path.join(root,'commit.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line.replace(/^\uFEFF/,'')));
 assert(samples.length>1);assert(samples.every(s=>s.api==='psapi!GetPerformanceInfo'&&!s.observationIncomplete&&s.commitHeadroomBytes>=0));assert(Date.parse(samples[0].at)<=Date.parse(receipt.browserStarted));assert(Date.parse(samples.at(-1).at)>=Date.parse(receipt.browserFinished));
 assert(all.some(e=>e.kind==='worker-send'&&e.command==='page.create'));}
console.log(JSON.stringify({status:'PASS',kind:'observation completeness, not acceptance',files:files.length,graphWorkers:workers.length,workerRequests:incoming.length}));
