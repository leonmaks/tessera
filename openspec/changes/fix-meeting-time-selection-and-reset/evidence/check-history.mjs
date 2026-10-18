import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
let count=0;const mismatches=[];
for(const change of ['use-24-hour-time-inputs','add-lazy-antd-meeting-time-picker','replace-antd-meeting-time-picker','refine-meeting-time-range','fix-meeting-popover-interactions']){
 const report=JSON.parse(readFileSync(`openspec/changes/${change}/evidence/post-implementation-gate.json`,'utf8'));
 for(const [path,hash]of Object.entries(report.reviewedArtifacts)){if(!path.startsWith('openspec/changes/'))continue;const actual=createHash('sha256').update(readFileSync(path)).digest('hex');count++;if(actual!==hash)mismatches.push(path);}
}
const report={status:mismatches.length?'FAIL':'PASS',count,mismatches};writeFileSync('openspec/changes/fix-meeting-time-selection-and-reset/evidence/historical-integrity.json',JSON.stringify(report,null,2));console.log(report);assert.deepEqual(mismatches,[]);
