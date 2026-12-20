import {resolve} from 'node:path';
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const oldRoot='openspec/changes/add-rich-block-tables-stage-2',newRoot='openspec/changes/archive/2026-11-13-add-rich-block-tables-stage-2',base=`${oldRoot}/evidence`,hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
if(existsSync(newRoot)||existsSync(`${base}/archive-relocation.json`))throw Error('Archive target or immutable relocation record already exists');
const post=JSON.parse(readFileSync(`${base}/post-implementation-gate.json`,'utf8'));
if(post.gateStatus!=='PASS'||post.archiveAllowed!==true||!readFileSync(`${base}/phase-post.txt`,'utf8').includes('GATE_STATUS: PASS'))throw Error('Actual POST clearance is required');
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${dir}/${e.name}`):[`${dir}/${e.name}`]);
const files=walk(oldRoot),immutableFiles={},byHash=new Map();
for(const p of files){const sha=hash(p);if(!byHash.has(sha))byHash.set(sha,p);if(p!==`${oldRoot}/tasks.md`)immutableFiles[p]=sha;}
const historicalVersions={};
for(const p of files.filter(p=>p.endsWith('.json'))){let value;try{value=JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));}catch{continue;}
 if(value&&typeof value==='object'&&value.reviewedArtifacts)for(const[source,sha]of Object.entries(value.reviewedArtifacts)){
  if(existsSync(source)&&hash(source)===sha)continue;
  const copy=byHash.get(sha);if(!copy)throw Error(`Missing exact historical artifact ${source}@${sha}`);historicalVersions[`${source}@${sha}`]=copy;
 }
}
writeFileSync(`${base}/archive-relocation.json`,JSON.stringify({oldRoot,newRoot,oldAbsoluteRoot:resolve(oldRoot).split(String.fromCharCode(92)).join('/'),newAbsoluteRoot:resolve(newRoot).split(String.fromCharCode(92)).join('/'),rule:'Normalize platform path separators when resolving, then replace only a matching leading old/new relative or recorded absolute root prefix. Historical versions resolve by exact SHA256; report bytes and embedded paths are never rewritten.',mutableLifecycleFiles:[`${oldRoot}/tasks.md`],immutableFiles,historicalVersions},null,2));
console.log(JSON.stringify({immutableFiles:Object.keys(immutableFiles).length,historicalVersions:Object.keys(historicalVersions).length}));
