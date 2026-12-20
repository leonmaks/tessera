import assert from'node:assert/strict';import{createHash}from'node:crypto';import{createReadStream,readFileSync,writeFileSync,existsSync}from'node:fs';import{spawnSync}from'node:child_process';
const root='openspec/changes/fix-cem07-coordinate-timeout',e=root+'/evidence',post=process.argv.includes('--post'),readOnly=process.argv.includes('--read-only');
const json=file=>JSON.parse(readFileSync(file,'utf8')),baseline=json(e+'/inherited-baseline.json'),scope=json(e+'/scope.json');
const cache=new Map();async function hash(file){if(!cache.has(file))cache.set(file,(async()=>{if(!existsSync(file))return null;const h=createHash('sha256');for await(const bytes of createReadStream(file))h.update(bytes);return h.digest('hex');})());return cache.get(file);}
const entries=Object.entries(baseline).filter(([file])=>file!=='docs/phase-control/CURRENT_PHASE.md'&&(!post||!scope.tests.includes(file)));let cursor=0,done=0;
await Promise.all(Array.from({length:8},async()=>{while(cursor<entries.length){const[file,expected]=entries[cursor++];assert.equal(await hash(file),expected,'Inherited drift '+file);if(++done%10000===0)console.log('Inherited hashes '+done+'/'+entries.length);}}));
if(!post)for(const file of scope.tests)if(!Object.hasOwn(baseline,file))assert(!existsSync(file),'Unapproved pre-PRE new source '+file);
if(post){const freeze=json(e+'/repair-freeze.json');for(const[file,entry]of Object.entries(freeze.files)){assert.equal(await hash(file),entry.sha256,'Repaired source drift '+file);assert.equal(await hash(entry.snapshot),entry.sha256,'Repaired snapshot drift '+file);}}
const prior=json('openspec/changes/archive/2026-11-14-compact-block-editor-menu/evidence/implementation-freeze-r12.json');
for(const[file,entry]of Object.entries(prior.files))if(!scope.tests.includes(file))assert.equal(await hash(file),entry.sha256,'Prior source drift '+file);
function git(args){const result=spawnSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8',maxBuffer:64*1024*1024,timeout:120000});assert.equal(result.status,0,String(result.error||result.stderr));return result.stdout;}
assert.equal(git(['rev-parse','HEAD']).trim(),'14bb4077f89d4c43be28e6ad2ed57914a8799fed');
assert.equal(await hash('upstream/baseline.json'),'59630cd9ee34ed05ba897a41c887c8d3f40ab08e0e33e05cb3c8e3331f44a4d8');
const changed=[...new Set([git(['diff','--name-only','-z','HEAD','--']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(text=>text.split('\0').filter(Boolean)))];
const outside=changed.filter(file=>!Object.hasOwn(baseline,file)&&!file.startsWith(root+'/')&&!scope.tests.includes(file)&&file!=='docs/phase-control/CURRENT_PHASE.md');assert.deepEqual(outside,[]);
const control=readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');assert(control.includes('ACTIVE_CHANGE: fix-cem07-coordinate-timeout\n'));assert(control.includes('NEXT_PHASE_ALLOWED: false'));
const result={status:'PASS',checkedAt:new Date().toISOString(),stage:post?'post-repair':'pre-implementation',baselineEntries:Object.keys(baseline).length,immutableEntriesVerified:entries.length,previousFrozenFilesVerified:Object.keys(prior.files).filter(file=>!scope.tests.includes(file)).length,productionChanges:0,originalCoordinateFixture:'unchanged',originalPerformanceSources:'unchanged',outside,nextPhaseAllowed:false};
if(!readOnly)writeFileSync(e+(post?'/integrity-after.json':'/integrity-before.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
