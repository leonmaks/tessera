import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root='openspec/changes/preserve-empty-row-click-caret',e=root+'/evidence';
const main='openspec/specs/editor-ui/spec.md';
const old=readFileSync(main),delta=readFileSync(root+'/specs/editor-ui/spec.md','utf8');
const hash=x=>createHash('sha256').update(x).digest('hex');
const header='## ADDED Requirements\n\n';
const name='Pointer activation preserves the clicked empty row';
const before=JSON.parse(readFileSync(e+'/baseline.json','utf8'));
if(hash(old)!==before.mainSha256||!delta.startsWith(header)||old.includes(name)||
   [...delta.matchAll(/^### Requirement: /gm)].length!==1||!delta.includes('### Requirement: '+name))throw Error('Unexpected spec baseline or delta');
const output=Buffer.concat([old,Buffer.from((old.at(-1)===10?'':'\n')+'\n'+delta.slice(header.length).trimEnd()+'\n')]);
const result={added:name,beforeSha256:hash(old),afterSha256:hash(output),retainedPrefixBytes:old.length};
if(process.argv.includes('--apply')){
  const checked=JSON.parse(readFileSync(e+'/sync-preview.json','utf8'));
  if(JSON.stringify(checked)!==JSON.stringify(result))throw Error('Reviewed preview changed');
  writeFileSync(main,output);
  writeFileSync(e+'/sync-result.json',JSON.stringify({ ...result, main, status: 'SYNCED' },null,2)+'\n',{flag:'wx'});
}else writeFileSync(e+'/sync-preview.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));
