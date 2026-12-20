import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root='openspec/changes/archive/2026-11-06-create-nested-sections-at-caret', e=root+'/evidence';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const p=e+'/closure-manifest.json';
if(existsSync(p)||existsSync(e+'/archive-review.json')||existsSync(e+'/completion.md'))throw Error('Closure evidence already exists');
const integrity=read(e+'/archive-integrity.json'),acceptance=read(e+'/acceptance.json');
if(integrity.status!=='PASS'||integrity.completed!==9||integrity.pending!==0)throw Error('Invalid archive integrity checkpoint');
for(const [p,h] of Object.entries({...acceptance.sourceFingerprints,...acceptance.desktopArtifactFingerprints}))if(hash(p)!==h)throw Error('Changed acceptance input: '+p);
const files=new Set([
 'docs/phase-control/CURRENT_PHASE.md','openspec/specs/editor-ui/spec.md','upstream/baseline.json',
 ...Object.keys(acceptance.sourceFingerprints),...Object.keys(acceptance.desktopArtifactFingerprints),
 ...['.openspec.yaml','proposal.md','design.md','tasks.md','tdd.md','bdd/rich-section-insertion.feature','specs/editor-ui/spec.md'].map(p=>root+'/'+p),
 ...readdirSync(e,{withFileTypes:true}).filter(f=>f.isFile()).map(f=>e+'/'+f.name),
]);
writeFileSync(p,JSON.stringify(Object.fromEntries([...files].map(f=>[f,hash(f)])),null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({snapshots:integrity.snapshots,files:files.size,manifestSha256:hash(p)}));
