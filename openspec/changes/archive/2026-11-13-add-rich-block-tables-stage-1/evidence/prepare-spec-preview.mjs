import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='openspec/changes/add-rich-block-tables-stage-1',out=`${base}/evidence/spec-sync-preview`;
const hash=value=>createHash('sha256').update(value).digest('hex');
const requirements=text=>[...text.matchAll(/^### Requirement: (.+)\r?$/gm)].map((match,index,all)=>({name:match[1],start:match.index,end:all[index+1]?.index??text.length,text:text.slice(match.index,all[index+1]?.index??text.length)}));
const scenarios=text=>[...text.matchAll(/^#### Scenario: (.+)\r?$/gm)].map((match,index,all)=>({name:match[1],text:text.slice(match.index,all[index+1]?.index??text.length)}));
const manifest=[];
for(const capability of ['editor-ui','import-export']){
 const main=`openspec/specs/${capability}/spec.md`,delta=`${base}/specs/${capability}/spec.md`,original=readFileSync(main,'utf8'),input=readFileSync(delta,'utf8');let merged=original;
 const sections=[...input.matchAll(/^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements\r?$/gm)];const changes=[];
 for(let i=0;i<sections.length;i++){
  const section=sections[i],kind=section[1],body=input.slice(section.index+section[0].length,sections[i+1]?.index??input.length);
  if(!['ADDED','MODIFIED'].includes(kind))throw Error(`Unexpected ${kind}; human merge required`);
  for(const change of requirements(body)){
   const existing=requirements(merged).filter(r=>r.name===change.name);if(existing.length>1)throw Error(`Duplicate ${change.name}`);
   if(kind==='MODIFIED'&&existing.length!==1)throw Error(`Missing existing ${change.name}`);
   let replacement=change.text.trimEnd()+'\n\n';
   if(existing[0]){
    const oldScenarios=scenarios(existing[0].text),newNames=new Set(scenarios(change.text).map(s=>s.name));
    for(const old of oldScenarios)if(!newNames.has(old.name))replacement+=old.text.trimEnd()+'\n\n';
    merged=merged.slice(0,existing[0].start)+replacement+merged.slice(existing[0].end);
   }else merged=merged.trimEnd()+'\n\n'+replacement;
   changes.push({kind,name:change.name});
  }
 }
 const purpose=text=>text.slice(text.indexOf('## Purpose'),text.indexOf('## Requirements'));
 if(purpose(original)!==purpose(merged))throw Error('Purpose drift');if(/^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements$/m.test(merged))throw Error('Delta heading leaked');
 const dir=`${out}/${capability}`;mkdirSync(dir,{recursive:true});writeFileSync(`${dir}/original.md`,original);writeFileSync(`${dir}/merged.md`,merged);
 manifest.push({capability,main,delta,originalSHA256:hash(original),mergedSHA256:hash(merged),changes});
}
writeFileSync(`${out}/manifest.json`,JSON.stringify({note:'Reviewed preview only. Main specs remain unchanged until POST and authorized archive sync.',capabilities:manifest},null,2));console.log(JSON.stringify(manifest.map(c=>({capability:c.capability,changes:c.changes.length,hash:c.mergedSHA256}))));
