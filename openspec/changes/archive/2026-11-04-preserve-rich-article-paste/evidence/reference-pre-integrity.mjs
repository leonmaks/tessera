import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
const root='openspec/changes/preserve-rich-article-paste',e=root+'/evidence';
const json=p=>JSON.parse(readFileSync(p,'utf8')),sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const git=a=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...a],{encoding:'utf8'}).trim();
const readonly=json(e+'/inherited-readonly-manifest.json'),overlay=json(e+'/overlay-manifest.json'),repair=json(e+'/reference-repair-manifest.json');
const findings=[],check=(p,h,label)=>{if(!existsSync(p)||sha(p)!==h)findings.push(label+': '+p);};
for(const [p,h] of Object.entries(readonly))check(p,h,'Inherited read-only drift');
for(const b of Object.values(overlay.snapshots))check(b.snapshot,b.sha256,'Original baseline drift');
for(const b of Object.values(repair.frozen))check(b.snapshot,b.sha256,'Reference checkpoint drift');
check(repair.additionalMutable.snapshot,repair.additionalMutable.sha256,'Outliner baseline drift');
check(repair.additionalMutable.path,repair.additionalMutable.sha256,'Outliner edited before extended PRE');
const historic=json(repair.frozen[e+'/pre-implementation-gate.json'].snapshot),historicalBindings=[];
for(const [p,h] of Object.entries(historic.reviewedArtifacts)){
 const replacement=repair.frozen[p]?.snapshot??p;check(replacement,h,'Original PRE artifact drift');
 if(replacement!==p)historicalBindings.push({path:p,snapshot:replacement,sha256:h});
}
const priorPath='openspec/changes/unify-block-move-shortcuts/evidence/post-implementation-gate.json',prior=json(priorPath),priorBindings=[];
for(const [p,h] of Object.entries(prior.reviewedArtifacts)){
 if(existsSync(p)&&sha(p)===h)continue;
 const b=overlay.snapshots[p];if(b&&b.sha256===h){check(b.snapshot,h,'Prior POST baseline drift');priorBindings.push({path:p,snapshot:b.snapshot,sha256:h});}
 else findings.push('Unresolved preceding POST artifact: '+p);
}
if(Object.keys(readonly).length!==467||Object.keys(overlay.snapshots).length!==13||Object.keys(historic.reviewedArtifacts).length!==521||Object.keys(prior.reviewedArtifacts).length!==466)findings.push('Frozen evidence counts differ');
const base='7f9417daae5af705e33eb17386fe169251679c41',pin='be800f171172c259d4dd942346e4d247a0783738';
if(git(['rev-parse','HEAD'])!==base||overlay.gitBase!==base)findings.push('Git base changed');
if(json('upstream/baseline.json').commit!==pin||git(['-C','.reference/logseq','rev-parse','HEAD'])!==pin)findings.push('Upstream pin changed');
if(existsSync('tests/unit/rich-article-reference.test.ts'))findings.push('Reference tests written before extended PRE');
const control=readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');
for(const field of ['ACTIVE_CHANGE: preserve-rich-article-paste','PHASE_STATUS: PLANNING','ACTIVE_PHASE: 07','NEXT_PHASE_ALLOWED: false','ARCHIVE_ALLOWED: false','- packages/outliner/src/index.ts','- tests/unit/rich-article-reference.test.ts'])if(!control.includes(field))findings.push('Missing control field: '+field);
const snapshots={};
for(const p of ['docs/phase-control/CURRENT_PHASE.md',root+'/tasks.md',e+'/apply-progress.json',e+'/reference-status.json']){
 const snapshot=e+'/reference-pre-snapshots/'+p;if(existsSync(snapshot))throw Error('No review snapshot overwrite: '+snapshot);
 mkdirSync(dirname(snapshot),{recursive:true});copyFileSync(p,snapshot);snapshots[p]={snapshot,sha256:sha(snapshot)};
}
writeFileSync(e+'/reference-pre-snapshot-manifest.json',JSON.stringify({reviewSession:'/root/rich_reference_pre',snapshots},null,2)+'\n');
const result={status:findings.length?'FAIL':'PASS',reviewSession:'/root/rich_reference_pre',gitBase:base,upstreamPin:pin,readonlyCount:Object.keys(readonly).length,originalBaselineCount:Object.keys(overlay.snapshots).length,referenceCheckpointCount:Object.keys(repair.frozen).length,originalPreArtifactCount:Object.keys(historic.reviewedArtifacts).length,priorPostArtifactCount:Object.keys(prior.reviewedArtifacts).length,historicalBindings,priorBindings,outlinerUnmodified:true,newReferenceTestAbsent:true,findings};
writeFileSync(e+'/reference-pre-integrity.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));process.exitCode=findings.length?1:0;
