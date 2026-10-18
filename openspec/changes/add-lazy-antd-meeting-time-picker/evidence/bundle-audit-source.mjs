import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const root='dist/desktop/web',html=readFileSync(root+'/index.html','utf8');
const files=readdirSync(root+'/assets').filter(n=>n.endsWith('.js'));
const metrics=files.map(name=>{const bytes=readFileSync(root+'/assets/'+name);return{name,raw:bytes.length,gzip:gzipSync(bytes).length};});
const entry=files.find(n=>n.startsWith('index-')),picker=files.find(n=>n.startsWith('meeting-time-picker-'));
assert(entry&&picker);assert(!html.includes('modulepreload'));assert(!readFileSync(root+'/assets/'+entry,'utf8').includes('-time-panel'));assert(readFileSync(root+'/assets/'+picker,'utf8').includes('-time-panel'));
const report={metrics,totalRaw:metrics.reduce((n,f)=>n+f.raw,0),totalGzip:metrics.reduce((n,f)=>n+f.gzip,0),eagerHtml:html,checks:'PASS: separate lazy picker chunk; no eager HTML preload; Ant panel strings absent from entry'};
writeFileSync('openspec/changes/add-lazy-antd-meeting-time-picker/evidence/bundle-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));

