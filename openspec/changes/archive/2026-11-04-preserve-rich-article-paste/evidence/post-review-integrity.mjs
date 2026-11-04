import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
const e='openspec/changes/preserve-rich-article-paste/evidence';
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const git=a=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...a],{encoding:'utf8'}).trim();
const findings=[];
const check=(p,h,label)=>{if(!existsSync(p)||sha(p)!==h)findings.push(`${label}: ${p}`);};
const inherited=json(e+'/inherited-readonly-manifest.json');
const overlay=json(e+'/overlay-manifest.json');
const repair=json(e+'/reference-repair-manifest.json');
const current=json(e+'/pre-implementation-gate.json');
for(const [p,h] of Object.entries(inherited))check(p,h,'Inherited drift');
for(const b of Object.values(overlay.snapshots))check(b.snapshot,b.sha256,'Baseline drift');
for(const b of Object.values(repair.frozen))check(b.snapshot,b.sha256,'Checkpoint drift');
check(repair.additionalMutable.snapshot,repair.additionalMutable.sha256,'Outliner baseline drift');
for(const [p,h] of Object.entries(current.reviewedArtifacts))check(p,h,'Current PRE drift');
const historical=json(repair.frozen[e+'/pre-implementation-gate.json'].snapshot);
for(const [p,h] of Object.entries(historical.reviewedArtifacts))check(repair.frozen[p]?.snapshot??p,h,'Original PRE drift');
const prior=json('openspec/changes/unify-block-move-shortcuts/evidence/post-implementation-gate.json');
const priorBindings=[];
for(const [p,h] of Object.entries(prior.reviewedArtifacts)){
 if(existsSync(p)&&sha(p)===h)continue;
 const b=overlay.snapshots[p];
 if(b&&b.sha256===h){check(b.snapshot,h,'Prior POST baseline drift');priorBindings.push({path:p,snapshot:b.snapshot,sha256:h});}
 else findings.push('Unresolved prior POST binding: '+p);
}
const base='7f9417daae5af705e33eb17386fe169251679c41',pin='be800f171172c259d4dd942346e4d247a0783738';
if(git(['rev-parse','HEAD'])!==base||overlay.gitBase!==base)findings.push('Git base movement');
if(json('upstream/baseline.json').commit!==pin||git(['-C','.reference/logseq','rev-parse','HEAD'])!==pin)findings.push('Upstream pin movement');
for(const p of ['apps/web/src/main.tsx','apps/web/src/basic-block-view.tsx'])check(p,overlay.snapshots[p].sha256,'Unneeded source changed');
if(Object.keys(inherited).length!==467||Object.keys(overlay.snapshots).length!==13||Object.keys(repair.frozen).length!==10||Object.keys(historical.reviewedArtifacts).length!==521||Object.keys(current.reviewedArtifacts).length!==549||Object.keys(prior.reviewedArtifacts).length!==466)findings.push('Evidence count mismatch');
const control=readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');
const scope=control.split('IMPLEMENTATION_SCOPE:')[1].split('PROCESS_CONTROL_SCOPE:')[0].split(/\r?\n/).filter(line=>line.startsWith('- ')).map(line=>line.slice(2));
const sourceFingerprints=Object.fromEntries(scope.map(p=>[p,sha(p)]));
const freezePath=e+'/post-review-source-freeze.json';
if(existsSync(freezePath)){for(const [p,h] of Object.entries(json(freezePath)))check(p,h,'Source/test changed during review');}
else writeFileSync(freezePath,JSON.stringify(sourceFingerprints,null,2)+'\n');
const result={status:findings.length?'FAIL':'PASS',reviewSession:'/root/rich_article_post',gitBase:base,upstreamPin:pin,counts:{inherited:467,baselines:13,checkpoints:10,historicalPre:521,currentPre:549,priorPost:466},sourceFingerprints,priorBindings,findings};
writeFileSync(e+'/post-review-integrity.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:result.status,counts:result.counts,reviewedSourcePaths:scope.length,findings},null,2));
process.exitCode=findings.length?1:0;
