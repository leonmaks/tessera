import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const root='dist/desktop/web',html=readFileSync(root+'/index.html','utf8'),files=readdirSync(root+'/assets').filter(name=>name.endsWith('.js'));
const metrics=files.map(name=>{const bytes=readFileSync(root+'/assets/'+name);return{name,raw:bytes.length,gzip:gzipSync(bytes).length};});
const entry=files.find(name=>name.startsWith('index-')),picker=files.find(name=>name.startsWith('meeting-time-picker-'));assert(entry&&picker);
assert(!html.includes('modulepreload'));assert(!readFileSync(root+'/assets/'+entry,'utf8').includes('tessera-time-option'));assert(readFileSync(root+'/assets/'+picker,'utf8').includes('tessera-time-option'));
for(const name of files){const content=readFileSync(root+'/assets/'+name,'utf8');for(const removed of ['RangePicker','timeColumnHeight','@ant-design','dayjs'])assert(!content.includes(removed),`${removed} unexpectedly remains in ${name}`);}
const manifest=JSON.parse(readFileSync('package.json','utf8'));assert.deepEqual(Object.keys(manifest.dependencies).sort(),['@tessera-ts/desktop-cli-runtime','react','react-dom'].sort());
const lock=readFileSync('pnpm-lock.yaml','utf8');assert(!/^\s*['"]?(?:antd@|dayjs@|@rc-component\/picker@)/m.test(lock));
const current=metrics.find(file=>file.name===picker),previous={raw:344136,gzip:113716};assert(current.raw<previous.raw);assert(current.gzip<previous.gzip);
const report={status:'PASS',metrics,previousPicker:previous,pickerReductionPercent:100*(1-current.raw/previous.raw),totalRaw:metrics.reduce((n,f)=>n+f.raw,0),totalGzip:metrics.reduce((n,f)=>n+f.gzip,0),checks:['Separate first-party lazy chunk; no eager HTML preload','No Ant/rc-picker/Day.js runtime or lock entry; original three direct runtime dependencies only','Native options absent from eager entry','Actual measured size compared with inherited Ant chunk']};
writeFileSync('openspec/changes/fix-meeting-time-selection-and-reset/evidence/bundle-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
