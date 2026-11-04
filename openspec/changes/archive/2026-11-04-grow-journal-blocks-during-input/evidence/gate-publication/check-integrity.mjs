import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='openspec/changes/grow-journal-blocks-during-input/evidence';
const e=base+'/gate-publication';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const preserved=JSON.parse(readFileSync(base+'/modes-v2/preserved.json','utf8')).files;
const built=JSON.parse(readFileSync(e+'/as-built.json','utf8')).files;
const history=JSON.parse(readFileSync(e+'/history.json','utf8')).snapshots;
const mismatches=[];
for(const [p,expected]of Object.entries({...preserved,...built}))if(hash(p)!==expected)mismatches.push(p);
for(const [p,entry]of Object.entries(history))if(hash(entry.snapshot)!==entry.sha256)mismatches.push('history:'+p);
const originalReports=[base+'/pre-implementation-gate.json',base+'/modes-v2/pre-implementation-gate.json',base+'/modes-v2/post-implementation-gate.json'];
let originalFingerprints=0;
for(const path of originalReports){const report=JSON.parse(readFileSync(history[path].snapshot,'utf8'));for(const [p,expected]of Object.entries(report.reviewedArtifacts)){originalFingerprints++;if(!history[p]||hash(history[p].snapshot)!==expected)mismatches.push('review:'+p);}}
for(const p of originalReports.slice(1))if(hash(p)!==history[p].sha256)mismatches.push('changed-original-report:'+p);
const result={status:mismatches.length?'FAIL':'PASS',preserved:Object.keys(preserved).length,asBuilt:Object.keys(built).length,historicalSnapshots:Object.keys(history).length,originalFingerprints,mismatches};
writeFileSync(e+'/integrity.json',JSON.stringify(result,null,2)+'\n');console.log(result);if(mismatches.length)process.exitCode=1;
