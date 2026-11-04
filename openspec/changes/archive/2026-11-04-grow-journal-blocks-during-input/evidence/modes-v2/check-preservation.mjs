import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const e='openspec/changes/grow-journal-blocks-during-input/evidence/modes-v2';
const files=JSON.parse(readFileSync(e+'/preserved.json','utf8')).files;
const mismatches=[];
for(const [path,sha] of Object.entries(files)){let actual;try{actual=createHash('sha256').update(readFileSync(path)).digest('hex');}catch{actual='MISSING';}if(actual!==sha)mismatches.push(path);}
const result={status:mismatches.length?'FAIL':'PASS',checked:Object.keys(files).length,mismatches};
writeFileSync(e+'/preservation-result.json',JSON.stringify(result,null,2)+'\n');console.log(result);if(mismatches.length)process.exitCode=1;
