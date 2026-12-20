import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='openspec/changes/add-rich-block-tables-stage-2',out=`${base}/evidence/spec-sync-preview`;
const hash=value=>createHash('sha256').update(value).digest('hex');
const requirements=text=>[...text.matchAll(/^### Requirement: (.+)\r?$/gm)].map((match,index,all)=>({name:match[1],start:match.index,end:all[index+1]?.index??text.length,text:text.slice(match.index,all[index+1]?.index??text.length)}));
const scenarios=text=>[...text.matchAll(/^#### Scenario: (.+)\r?$/gm)].map(match=>match[1]);
export function merge(main,input){let merged=main;const eol=main.includes('\r\n')?'\r\n':'\n',sections=[...input.matchAll(/^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements\r?$/gm)],changes=[];
 for(let i=0;i<sections.length;i++){
  const section=sections[i],kind=section[1],body=input.slice(section.index+section[0].length,sections[i+1]?.index??input.length);
  if(!['ADDED','MODIFIED'].includes(kind))throw Error(`Unsupported delta kind ${kind}`);
  for(const change of requirements(body)){
   const existing=requirements(merged).filter(r=>r.name===change.name);if(existing.length>1)throw Error(`Duplicate ${change.name}`);if(kind==='MODIFIED'&&existing.length!==1)throw Error(`Missing ${change.name}`);
   const replacement=change.text.trimEnd().replace(/\r?\n/g,eol)+eol+eol;
   if(existing[0]){const retained=new Set(scenarios(change.text));for(const old of scenarios(existing[0].text))if(!retained.has(old))throw Error(`Missing retained scenario ${old}`);if(kind==='ADDED'&&existing[0].text.trim()!==replacement.trim())throw Error(`Conflicting addition ${change.name}`);merged=merged.slice(0,existing[0].start)+replacement+merged.slice(existing[0].end);}
   else merged+=(merged.endsWith(eol+eol)?'':merged.endsWith(eol)?eol:eol+eol)+replacement;
   changes.push({kind,name:change.name});
  }
 }
 const changed=new Set(changes.map(c=>c.name));for(const old of requirements(main))if(!changed.has(old.name)&&requirements(merged).find(r=>r.name===old.name)?.text!==old.text)throw Error(`Unrelated requirement drift ${old.name}`);
 const purpose=text=>text.slice(text.indexOf('## Purpose'),text.indexOf('## Requirements'));if(purpose(main)!==purpose(merged))throw Error('Purpose drift');return{merged,changes};
}
const manifest=[];for(const capability of ['editor-ui','import-export']){
 const main=`openspec/specs/${capability}/spec.md`,delta=`${base}/specs/${capability}/spec.md`,original=readFileSync(main,'utf8'),input=readFileSync(delta,'utf8'),result=merge(original,input);if(merge(result.merged,input).merged!==result.merged)throw Error('Not idempotent');
 const dir=`${out}/${capability}`;mkdirSync(dir,{recursive:true});writeFileSync(`${dir}/original.md`,original);writeFileSync(`${dir}/merged.md`,result.merged);manifest.push({capability,main,delta,originalSHA256:hash(original),mergedSHA256:hash(result.merged),changes:result.changes});
}
writeFileSync(`${out}/manifest.json`,JSON.stringify({note:'Preview only. Main specs remain unchanged until independent and actual machine POST.',capabilities:manifest},null,2));console.log(JSON.stringify(manifest.map(c=>({capability:c.capability,changes:c.changes.length,sha256:c.mergedSHA256}))));
