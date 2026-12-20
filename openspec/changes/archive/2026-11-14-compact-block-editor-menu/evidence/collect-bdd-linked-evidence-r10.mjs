import {readFileSync,writeFileSync,existsSync,statSync,readdirSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,dirname,basename,relative} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='openspec/changes/compact-block-editor-menu/evidence',hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),manifest={},summaries={};
for(const name of ['r10b-bdd.json','r10b-bdd-compat.json']){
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
    const copy=(source,target)=>{if(statSync(source).isDirectory()){for(const child of readdirSync(source))copy(source+'/'+child,target+'/'+child);return;}mkdirSync(dirname(target),{recursive:true});if(existsSync(target))assert.equal(hash(source),hash(target));else copyFileSync(source,target);manifest[source]={path:target,sha256:hash(target)};};
    copy(path,root+'/bdd-linked-artifacts/'+basename(path));
   }
  }
 }
 summaries[name]={scenarios,steps,status:'PASS'};
}
assert.equal(summaries['r10b-bdd.json'].scenarios,8);assert.equal(summaries['r10b-bdd-compat.json'].scenarios,5);
const result={status:'PASS',preserveOriginalReports:true,summaries,linkedFiles:manifest};writeFileSync(root+'/r10-bdd-linked-evidence.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,linkedFiles:Object.keys(manifest).length}));
