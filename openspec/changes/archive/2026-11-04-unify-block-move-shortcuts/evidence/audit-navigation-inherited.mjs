import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const root='openspec/changes/unify-block-move-shortcuts/evidence',manifest=JSON.parse(readFileSync(root+'/navigation-readonly-manifest.json','utf8')),mismatches=[];
for(const [path,expected]of Object.entries(manifest)){try{const actual=createHash('sha256').update(readFileSync(path)).digest('hex');if(actual!==expected)mismatches.push({path,expected,actual});}catch(error){mismatches.push({path,error:String(error)});}}
const result={status:mismatches.length?'FAIL':'PASS',paths:Object.keys(manifest).length,mismatches};writeFileSync(root+'/navigation-inherited-audit.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(mismatches.length)process.exitCode=1;
