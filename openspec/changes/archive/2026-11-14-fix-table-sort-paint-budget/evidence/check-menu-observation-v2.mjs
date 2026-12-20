import fs from 'node:fs';import path from 'node:path';
const root=process.argv[2],probe=process.argv.includes('--probe'),dir=probe?root:path.join(root,'observers'),issues=[];
const require=(condition,message)=>{if(!condition)issues.push(message);};
const groups=fs.readdirSync(dir).filter(f=>f.endsWith('.jsonl')).map(file=>({file,events:fs.readFileSync(path.join(dir,file),'utf8').trim().split('\n').map(JSON.parse)}));
require(groups.length>0,'No observer logs');
for(const g of groups){require(g.events[0].kind==='start',g.file+' missing start');const end=g.events.at(-1);require(end.kind==='end',g.file+' missing end');require(end.code===0,g.file+' nonzero exit');require(end.dropped===0,g.file+' dropped/missing count');require(!end.writeError,g.file+' write error');for(let i=1;i<g.events.length;i++)require(BigInt(g.events[i].hr)>=BigInt(g.events[i-1].hr),g.file+' non-monotonic log');}
const all=groups.flatMap(g=>g.events),workers=groups.filter(g=>g.events.some(e=>e.kind==='graph-observer-ready'));require(workers.length>0,'No graph worker');
const chains=new Map(),fetches=new Map(),http=new Map();
function add(map,key,e){if(!map.has(key))map.set(key,[]);map.get(key).push(e);}
for(const e of all){
 if(['worker-send','worker-receive','worker-return','worker-reply'].includes(e.kind)){const thread=['worker-send','worker-reply'].includes(e.kind)?e.worker:e.thread;require(Number.isInteger(thread)&&thread>0,'Invalid worker identity');add(chains,`${e.pid}:${thread}:${e.id}`,e);}
 if(e.kind.startsWith('fetch-'))add(fetches,`${e.pid}:${e.thread}:${e.request}`,e);
 if(e.kind.startsWith('http-'))add(http,`${e.pid}:${e.thread}:${e.request}`,e);
}
const byTime=events=>events.toSorted((a,b)=>BigInt(a.hr)<BigInt(b.hr)?-1:BigInt(a.hr)>BigInt(b.hr)?1:0);
const chainsAudit=[];require(chains.size>0,'No worker requests');
for(const[key,events]of chains){const ordered=byTime(events),kinds=ordered.map(e=>e.kind),expected=['worker-send','worker-receive','worker-return','worker-reply'];const complete=kinds.join(',')===expected.join(',');require(complete,'Incomplete/out-of-order worker chain '+key+': '+kinds.join(','));chainsAudit.push({key,complete,events:ordered});}
const fetchAudit=[];require(fetches.size>0,'No fetch lifecycle');
for(const[key,events]of fetches){const ordered=byTime(events),kinds=ordered.map(e=>e.kind),count=k=>kinds.filter(x=>x===k).length;const failed=count('fetch-error')===1;
 require(kinds[0]==='fetch-create'&&count('fetch-create')===1,'Missing/duplicate fetch create '+key);require(count('fetch-error')<=1&&count('fetch-trailers')<=1,'Duplicate fetch terminal '+key);
 require(failed||count('fetch-trailers')===1,'Unfinished fetch '+key);if(!failed)require(kinds.join(',')==='fetch-create,fetch-bodySent,fetch-headers,fetch-trailers','Incomplete successful fetch '+key);
 if(failed)require(kinds.at(-1)==='fetch-error'&&count('fetch-bodySent')<=1&&count('fetch-headers')<=1,'Invalid failed fetch lifecycle '+key);
 fetchAudit.push({key,outcome:failed?'ERROR':'COMPLETE',events:ordered});}
const httpAudit=[];require(http.size>0,'No HTTP lifecycle');
for(const[key,events]of http){const ordered=byTime(events),kinds=ordered.map(e=>e.kind),count=k=>kinds.filter(x=>x===k).length;
 require(kinds[0]==='http-request'&&count('http-request')===1,'Missing/duplicate HTTP request '+key);require(count('http-close')===1,'Missing/duplicate HTTP close '+key);require(count('http-finish')<=1,'Duplicate HTTP finish '+key);
 if(count('http-finish'))require(kinds.indexOf('http-finish')<kinds.indexOf('http-close'),'HTTP finish after close '+key);
 httpAudit.push({key,outcome:count('http-finish')?'FINISHED':'CLOSED_BEFORE_FINISH',events:ordered});}
require(all.some(e=>e.kind==='sqlite-exec'&&e.verb==='COMMIT'),'No COMMIT observation');
let native;
if(!probe){const receipt=JSON.parse(fs.readFileSync(path.join(root,'receipt.json'),'utf8').replace(/^\uFEFF/,'')),samples=fs.readFileSync(path.join(root,'commit.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line.replace(/^\uFEFF/,'')));
 require(samples.length>1,'No native interval');require(samples.every(s=>s.api==='psapi!GetPerformanceInfo'&&!s.observationIncomplete&&s.commitHeadroomBytes>=0),'Invalid native sample');require(Date.parse(samples[0].at)<=Date.parse(receipt.browserStarted),'No native leading sample');require(Date.parse(samples.at(-1).at)>=Date.parse(receipt.browserFinished),'No native trailing sample');require(all.some(e=>e.kind==='worker-send'&&e.command==='page.create'),'No observed page.create');
 native={count:samples.length,first:samples[0].at,last:samples.at(-1).at,minHeadroom:Math.min(...samples.map(s=>s.commitHeadroomBytes))};}
const result={status:issues.length?'INCOMPLETE':'COMPLETE',kind:'observation integrity only, not acceptance',issues,files:groups.map(g=>g.file),graphWorkers:workers.length,chains:chainsAudit,fetches:fetchAudit,http:httpAudit,native};
fs.writeFileSync(path.join(root,'observation-audit.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({status:result.status,issues,files:groups.length,chains:chains.size,fetches:fetches.size,http:http.size}));if(issues.length)process.exitCode=1;
