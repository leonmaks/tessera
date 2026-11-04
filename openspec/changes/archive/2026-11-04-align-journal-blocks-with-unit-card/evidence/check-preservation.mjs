import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base='openspec/changes/align-journal-blocks-with-unit-card/evidence';
const frozen=JSON.parse(readFileSync(base+'/preserved.json','utf8'));
const mismatches=[];
for(const [path,expected] of Object.entries(frozen.files)){
 let actual;try{actual=createHash('sha256').update(readFileSync(path)).digest('hex');}catch{actual='MISSING';}
 if(actual!==expected)mismatches.push({path,expected,actual});
}
const result={status:mismatches.length?'FAIL':'PASS',checked:Object.keys(frozen.files).length,mismatches};
writeFileSync(base+'/preservation-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(mismatches.length)process.exitCode=1;
