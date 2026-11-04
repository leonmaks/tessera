import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const evidence='openspec/changes/add-block-reorder-actions/evidence';
const manifest=JSON.parse(readFileSync(evidence+'/inherited-readonly-manifest.json','utf8'));
const mismatches=[];
for(const [path,expected] of Object.entries(manifest)){
 try{
  const bytes=readFileSync(path);
  const actual=createHash('sha256').update(bytes).digest('hex');
  if(actual!==expected)mismatches.push({path,expected,actual});
 }catch(error){mismatches.push({path,error:String(error)});}
}
const result={status:mismatches.length?'FAIL':'PASS',paths:Object.keys(manifest).length,mismatches};
writeFileSync(evidence+'/inherited-audit.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
if(mismatches.length)process.exitCode=1;
