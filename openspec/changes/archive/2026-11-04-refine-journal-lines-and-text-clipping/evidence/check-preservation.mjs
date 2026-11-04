import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const e='openspec/changes/refine-journal-lines-and-text-clipping/evidence';const files=JSON.parse(readFileSync(e+'/preserved.json','utf8')).files;const mismatches=[];
for(const [file,expected]of Object.entries(files)){let actual;try{actual=createHash('sha256').update(readFileSync(file)).digest('hex');}catch{actual='MISSING';}if(actual!==expected)mismatches.push(file);}
const result={status:mismatches.length?'FAIL':'PASS',checked:Object.keys(files).length,mismatches};writeFileSync(e+'/preservation-result.json',JSON.stringify(result,null,2));console.log(result);if(mismatches.length)process.exitCode=1;
