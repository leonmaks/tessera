import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
const root='openspec/changes/align-rich-section-disclosure', e=root+'/evidence';
const hash=p=>existsSync(p)?createHash('sha256').update(readFileSync(p)).digest('hex'):null;
const base=JSON.parse(readFileSync(e+'/baseline.json','utf8'));
const stage=process.argv[2];
if(!/^(pre(?:-r[23])?|post)$/.test(stage))throw Error('Invalid stage');
const manifest=e+'/'+stage+'-manifest.json';
if(existsSync(manifest))throw Error('Preserve original evidence');
for(const [p,h] of Object.entries(base.inherited))if(hash(p)!==h)throw Error('Inherited path drift: '+p);
if(hash('openspec/specs/editor-ui/spec.md')!==base.mainSha256)throw Error('Main spec changed before sync');
const preimage=stage==='pre-r3'?JSON.parse(readFileSync(e+'/pre-repair-production.json','utf8')):base.owned;
if(stage.startsWith('pre'))for(const [p,h] of Object.entries(preimage)){
 if(h&&(p.startsWith('apps/')||p.startsWith('packages/'))&&hash(p)!==h)throw Error('Production changed before PRE');
}
const source=new Set([
 ...Object.keys(base.owned), ...['.openspec.yaml','proposal.md','design.md','tasks.md','specs/editor-ui/spec.md'].map(p=>root+'/'+p),
 'AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md',
 'docs/phase-control/CURRENT_PHASE.md','upstream/baseline.json','openspec/specs/editor-ui/spec.md',
 ...readdirSync(e,{withFileTypes:true}).filter(f=>f.isFile()).map(f=>e+'/'+f.name),
]);
const map={};
for(const p of source){
 const target=e+'/'+stage+'-snapshots/'+(p.startsWith(root+'/')?'change/'+p.slice(root.length+1):p)+(p.endsWith('.log')?'.txt':'');
 if(existsSync(target))throw Error('Snapshot already exists');
 mkdirSync(dirname(target),{recursive:true});copyFileSync(p,target);map[target]={source:p,sha256:hash(target)};
}
writeFileSync(manifest,JSON.stringify(map,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({snapshots:source.size,sha256:hash(manifest),inherited:Object.keys(base.inherited).length}));
