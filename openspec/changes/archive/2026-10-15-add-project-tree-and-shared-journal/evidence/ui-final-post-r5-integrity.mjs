import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ev='openspec/changes/add-project-tree-and-shared-journal/evidence/';
const out=ev+'ui-final-post-r5-snapshots/';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const results=[];
function check(name,raw,resolve=p=>p){const map=Array.isArray(raw)?Object.fromEntries(raw.map(x=>[x.path,x.sha256])):raw;const errors=[];for(const [p,h]of Object.entries(map)){const q=resolve(p);if(!fs.existsSync(q)||!fs.statSync(q).size||sha(q)!==h)errors.push(p);}results.push({name,count:Object.keys(map).length,errors});if(errors.length)throw Error(name+': '+errors.join(','));}
const pre=read(ev+'pre-implementation-gate.json');const old=read(ev+'ui-final-post-gate-fail.json');
if(sha(ev+'pre-implementation-gate.json')!=='7e54dcb01a2ea4207f1ee73f5be1b56eb1fd218e8eac3ce195e86e2cac13893c')throw Error('PRE hash');
if(sha(ev+'ui-final-post-gate-fail.json')!=='1cd021e3c8d158d11b14991997b4023ae59c153ebdc9a788505b76d75fc64a56')throw Error('FAIL hash');
check('primary repair PRE',pre.reviewedArtifacts);check('immutable initial POST FAIL',old.reviewedArtifacts);
const effective=read(ev+'ui-effective-prerequisite-preservation.json');check('effective prerequisite guard',effective);
const r5=read(ev+'ui-candidate-r5-sources.json'),r2=read(ev+'ui-candidate-r2-sources.json');check('final UI source candidate',r5);
const deltas=Object.keys(r5).filter(p=>r5[p]!==r2[p]);if(JSON.stringify(deltas.slice().sort())!==JSON.stringify(['apps/web/src/main.tsx','apps/web/src/project-provider.ts','apps/web/src/event-card.tsx'].sort()))throw Error('repair scope');
const chain=read(ev+'ui-query-repair-chain.json');const original=read(ev+'ui-prerequisite-preservation.json');
if(sha(ev+'ui-prerequisite-preservation.json')!==chain.originalManifestUneditedSha256)throw Error('original manifest altered');
check('original guard with closed one-file query exception',original,p=>p===chain.onlyAdmittedSourceOverride.path?chain.onlyAdmittedSourceOverride.originalSource:p);
if(sha(chain.onlyAdmittedSourceOverride.path)!==chain.onlyAdmittedSourceOverride.after)throw Error('query override');
for(const n of ['ui-bdd-fixture-pre.json','ui-pj37-binding-pre.json','ui-desktop-fixture-pre.json','ui-desktop-history-given-pre.json'])check(n,read(ev+n).reviewedArtifacts);
for(const n of ['pre-implementation-gate.json','post-implementation-gate.json']){const p=chain.closedChange+'/evidence/'+n;const j=read(p);check('closed query '+n,j.reviewedArtifacts,q=>fs.existsSync(q)?q:q.replace('openspec/changes/repair-project-journal-query-budget/',chain.closedChange+'/'));}
const originalSources=read(ev+'ui-original-sources.json');
check('original ten source snapshots',originalSources,p=>ev+'ui-original-sources/'+p);
for(const p of ['tests/unit/app-routes.test.ts','tests/unit/desktop-policy-close-bounds-zoom.test.ts']){const before=fs.readFileSync(ev+'ui-original-sources/'+p);if(!fs.readFileSync(p).subarray(0,before.length).equals(before))throw Error('old test prefix altered '+p);}
if(sha('tests/bdd/features/project-journals.feature')!=='4ce44ae6ade1af0099edfe7790fb6a46a2cdbaad41193731edf6e1fb116b1fa9')throw Error('original feature');
const visual=read(ev+'ui-visual-qa-r5/manifest.json');check('r5 visual evidence',Object.fromEntries(Object.entries(visual).map(([p,h])=>[ev+'ui-visual-qa-r5/'+p,h])));
if(fs.existsSync(out))throw Error('snapshot destination already exists');fs.mkdirSync(out,{recursive:true});
const mutable=new Set();const prefix=ev+'ui-post-findings-repair-pre-snapshots/';
for(const p of Object.keys(pre.reviewedArtifacts))if(p.startsWith(prefix)){const source=p.slice(prefix.length);if(fs.existsSync(source)&&fs.statSync(source).isFile())mutable.add(source);}
const walk=d=>{if(!fs.existsSync(d))return;for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=d+'/'+e.name;if(e.isDirectory()){if(!['node_modules','dist','.git'].includes(e.name))walk(p);}else mutable.add(p);}};
for(const p of ['apps','packages','tests','scripts','docs','openspec/specs'])walk(p);
for(const p of fs.readdirSync('openspec/changes/add-project-tree-and-shared-journal')){const q='openspec/changes/add-project-tree-and-shared-journal/'+p;if(fs.statSync(q).isFile())mutable.add(q);}
for(const n of ['ui-openspec-verify-r5.md','pre-implementation-gate.json','post-implementation-gate.json','ui-final-status.json'])mutable.add(ev+n);
const sources={},artifacts={};
for(const p of [...mutable].sort()){if(!fs.statSync(p).size)continue;const q=out+p;fs.mkdirSync(path.dirname(q),{recursive:true});fs.copyFileSync(p,q);const h=sha(q);if(h!==sha(p))throw Error('snapshot mismatch '+p);sources[p]={snapshot:q,sha256:h,bytes:fs.statSync(q).size};artifacts[q]=h;}
// Existing reviewed evidence, prior snapshots and archived dependencies are immutable.
// Replace any mutable current input with its review snapshot; never depend on future lifecycle writes.
for(const map of [pre.reviewedArtifacts,old.reviewedArtifacts,effective])for(const [p,h]of Object.entries(map))if(!mutable.has(p))artifacts[p]=h;
for(const n of fs.readdirSync(ev,{withFileTypes:true})){
 if(!n.isFile()||n.name.startsWith('ui-final-post-r5')||mutable.has(ev+n.name))continue;
 if(fs.statSync(ev+n.name).size)artifacts[ev+n.name]=sha(ev+n.name);
}
for(const [p,h]of Object.entries(artifacts)){if(!fs.statSync(p).size||sha(p)!==h)throw Error('reviewed fingerprint '+p);}
fs.writeFileSync(out+'source-snapshots.json',JSON.stringify(sources,null,2)+'\n');artifacts[out+'source-snapshots.json']=sha(out+'source-snapshots.json');
fs.writeFileSync(out+'integrity.json',JSON.stringify({results,deltas,snapshotCount:Object.keys(sources).length,reviewedArtifactCount:Object.keys(artifacts).length,drift:0},null,2)+'\n');artifacts[out+'integrity.json']=sha(out+'integrity.json');
fs.writeFileSync(out+'reviewed-artifacts.json',JSON.stringify(artifacts,null,2)+'\n');
console.log(JSON.stringify({checks:results.map(({name,count,errors})=>({name,count,errors})),deltas,snapshotCount:Object.keys(sources).length,artifactCount:Object.keys(artifacts).length,drift:0},null,2));
