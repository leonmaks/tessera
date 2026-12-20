import {readFileSync,writeFileSync,existsSync,statSync,readdirSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,dirname,basename,relative} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='openspec/changes/compact-block-editor-menu/evidence',hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),manifest={},summaries={},linkedRoots=new Set();
for(const name of ['r12-bdd.json','r12-bdd-compat.json','r12-bdd-section-insertion.json']){
 const features=JSON.parse(readFileSync(root+'/'+name,'utf8'));let scenarios=0,steps=0;
 for(const feature of features)for(const element of feature.elements??[]){
  if(element.type!=='scenario')continue;scenarios++;
  for(const step of element.steps??[]){assert.equal(step.result.status,'passed',name+' '+element.name+' '+step.name);steps++;
   for(const embedding of step.embeddings??[]){
    if(embedding.mime_type!=='text/plain')continue;
    const path=Buffer.from(embedding.data,'base64').toString('utf8').trim().replaceAll('\\','/');
    if(!path.startsWith('.tmp/'))continue;
    assert(resolve(path).startsWith(resolve('.tmp')+'/')||relative(resolve('.tmp'),resolve(path)).split(/[\\/]/)[0]!=='..');
    assert(existsSync(path),'Missing linked BDD evidence '+path);
    linkedRoots.add(path);
    const copy=(source,target)=>{if(statSync(source).isDirectory()){for(const child of readdirSync(source))copy(source+'/'+child,target+'/'+child);return;}mkdirSync(dirname(target),{recursive:true});if(existsSync(target))assert.equal(hash(source),hash(target));else copyFileSync(source,target);manifest[source]={path:target,sha256:hash(target)};};
    copy(path,root+'/bdd-linked-artifacts/'+basename(path));
   }
  }
 }
 summaries[name]={scenarios,steps,status:'PASS'};
}
assert.equal(summaries['r12-bdd.json'].scenarios,9);assert.equal(summaries['r12-bdd-compat.json'].scenarios,5);
assert.equal(summaries['r12-bdd-section-insertion.json'].scenarios,16);
assert.equal(linkedRoots.size,5,'Preserve LTP, two native-draft, autosave and coordinate reports');
const receipt=JSON.parse(readFileSync(root+'/continuation-command-receipts-r12.json','utf8')).find(check=>check.name==='r12-bdd');assert.equal(receipt.status,'PASS');
const start=Date.parse(receipt.started),end=Date.parse(receipt.finished),compactReports=[];
for(const id of ['CEM01','CEM02','CEM03','CEM04']){
 const names=readdirSync(root).filter(name=>{const match=name.match(new RegExp('^compact-bdd-'+id+'-(\\d+)\\.json$'));return match&&Number(match[1])>=start&&Number(match[1])<=end;});
 assert.equal(names.length,1,'Exactly one original browser report for '+id);const path=root+'/'+names[0],source='.tmp/'+names[0],report=JSON.parse(readFileSync(path,'utf8'));
 assert.equal((report.errors??[]).length,0);for(const field of ['unexpected','skipped','flaky'])assert.equal(report.stats[field],0);assert(report.stats.expected>0);assert.equal(hash(source),hash(path));manifest[source]={path,sha256:hash(path)};compactReports.push(path);
}
const result={status:'PASS',preserveOriginalReports:true,summaries,linkedRoots:[...linkedRoots],compactReports,linkedFiles:manifest};writeFileSync(root+'/r12-bdd-linked-evidence.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,linkedFiles:Object.keys(manifest).length}));
