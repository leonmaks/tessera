import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const c='openspec/changes/grow-journal-blocks-during-input',b=c+'/evidence',e=b+'/commit-packaging';
const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const bad=m=>Object.entries(m).filter(([p,h])=>!existsSync(p)||!readFileSync(p).length||hash(p)!==h).map(([p])=>p);
const git=(...args)=>execFileSync('git',['-c','core.longpaths=true','-c','core.fsmonitor=false',...args],{encoding:'utf8'});
const pre=json(e+'/pre-implementation-gate.json'),logs=json(e+'/logs.json').files;
const built=json(b+'/gate-publication/as-built.json').files,preserved=json(b+'/modes-v2/preserved.json').files,history=json(b+'/gate-publication/history.json').snapshots;
const control=read('docs/phase-control/CURRENT_PHASE.md'),priorControl=git('show','HEAD:docs/phase-control/CURRENT_PHASE.md');
const entries=t=>t.split(/\r?\n/).filter(l=>l.startsWith('- ')).map(l=>l.slice(2));
const priorSet=new Set(entries(priorControl)),currentSet=new Set(entries(control));
const added=entries(control).filter(p=>!priorSet.has(p)),removed=entries(priorControl).filter(p=>!currentSet.has(p));
const failures=[...read(e+'/post-commit-scope-failure.log').matchAll(/^FAIL (.+): changed outside approved implementation\/process scope$/gm)].map(m=>m[1]);
const same=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
const badHistory=Object.entries(history).filter(([,v])=>hash(v.snapshot)!==v.sha256).map(([p])=>p);
let originalFingerprints=0;const badOriginal=[];
for(const p of [b+'/pre-implementation-gate.json',b+'/modes-v2/pre-implementation-gate.json',b+'/modes-v2/post-implementation-gate.json'])for(const [f,h]of Object.entries(json(history[p].snapshot).reviewedArtifacts)){originalFingerprints++;if(!history[f]||hash(history[f].snapshot)!==h)badOriginal.push(f);}
const publication=json(b+'/gate-publication/post-implementation-gate.json');
const aliases={[b+'/pre-implementation-gate.json']:e+'/canonical-pre-before.json',[b+'/post-implementation-gate.json']:e+'/canonical-post-before.json'};
const publicationMap=Object.fromEntries(Object.entries(publication.reviewedArtifacts).map(([p,h])=>[aliases[p]??p,h]));
const patterns={'focused-unit.log':/13 passed/,'focused-bdd.log':/4 scenarios \(4 passed\)/,'legacy-mode-bdd.log':/1 scenario \(1 passed\)/,'browser-automatic.log':/2 passed/,'browser-fixed.log':/2 passed/,'browser-disclosure.log':/1 passed/,'browser-legacy.log':/15 passed/,'verify.log':/631 passed/,'parity.log':/41 passed/,'regressions.log':/29 passed/,'openspec-all.log':/37 passed, 0 failed/,'build.log':/built in/,'red-unit.log':/8 failed \| 5 passed/,'red-browser.log':/Expected:\s*> 58[\s\S]*Received:\s+38/};
const checks={
  head:git('rev-parse','HEAD').trim()==='e44e004ad5f3ed7e9d8dc1e822366648151218ef',
  exact187LogRegistration:Object.keys(logs).length===187&&same(added,Object.keys(logs))&&same(failures,Object.keys(logs))&&removed.length===0,
  onlyHistoricalLogs:Object.keys(logs).every(p=>p.endsWith('.log')&&!p.startsWith(b+'/')),
  onlyControlLogRegistration:control.split(/\r?\n/).filter(l=>!l.startsWith('- ')||!added.includes(l.slice(2))).join('\n').trimEnd()===priorControl.replace(/\r\n/g,'\n').trimEnd(),
  pre387Fingerprints:Object.keys(pre.reviewedArtifacts).length===387&&bad(pre.reviewedArtifacts).length===0,
  canonicalPre:hash(e+'/pre-implementation-gate.json')===hash(b+'/pre-implementation-gate.json')&&hash(b+'/pre-implementation-gate.json')==='404138231f9f6142c3eb2058ba59f647c97aee45d35b45b1a928272340b50ccd',
  preHasNoLiveCanonicalAliases:!Object.hasOwn(pre.reviewedArtifacts,b+'/pre-implementation-gate.json')&&!Object.hasOwn(pre.reviewedArtifacts,b+'/post-implementation-gate.json'),
  preControlTransition:read(e+'/pre-snapshots/docs/phase-control/CURRENT_PHASE.md').replace('PHASE_STATUS: PLANNING','PHASE_STATUS: VERIFICATION')===control,
  logs:bad(logs).length===0,preserved:bad(preserved).length===0,asBuilt:bad(built).length===0,
  sourceMatchesCommit:Object.keys(built).every(p=>createHash('sha256').update(execFileSync('git',['-c','core.longpaths=true','-c','core.fsmonitor=false','show','HEAD:'+p])).digest('hex')===hash(p)),
  history:badHistory.length===0,originalFingerprints:badOriginal.length===0,priorPublication179: Object.keys(publication.reviewedArtifacts).length===179&&bad(publicationMap).length===0,
  sealedPriorCanonical:hash(e+'/canonical-pre-before.json')===hash(b+'/gate-publication/pre-implementation-gate.json')&&hash(e+'/canonical-post-before.json')===hash(b+'/gate-publication/post-implementation-gate.json'),
  gateUnchanged:git('diff','HEAD','--','scripts/phase-quality-gate.mjs','upstream/baseline.json').trim()==='',
  requiredRecordedLogs:Object.entries(patterns).every(([p,re])=>re.test(read(b+'/modes-v2/'+p))),
  liveMetadata:read(b+'/modes-v2/live-before.json')===read(b+'/modes-v2/live-after.json'),
  strict:/is valid/.test(read(e+'/post-strict.log')),safeAudit:/GATE_STATUS: PASS/.test(read(e+'/post-safe-audit.log')),latePre:/GATE_STATUS: PASS/.test(read(e+'/machine-pre.log')),
  control:control.includes('BASE_COMMIT: d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51')&&control.includes('PHASE_STATUS: VERIFICATION')&&control.includes('ARCHIVE_ALLOWED: false')&&control.includes('NEXT_PHASE_ALLOWED: false'),
  historicalQualification:read(b+'/modes-v2/post-transition-blocker.md').includes('checked the canonical earlier input-growth PRE')&&read(e+'/plan.md').includes('User explicitly requested a commit'),
  ownPreFailurePreserved:/GATE_STATUS: FAIL/.test(read(e+'/machine-pre-self-reference-failure.log')),
};
const result={status:Object.values(checks).every(Boolean)?'PASS':'FAIL',checks,counts:{logs:Object.keys(logs).length,preFingerprints:Object.keys(pre.reviewedArtifacts).length,preserved:Object.keys(preserved).length,asBuilt:Object.keys(built).length,historicalSnapshots:Object.keys(history).length,originalFingerprints,publicationPostFingerprints:Object.keys(publication.reviewedArtifacts).length},mismatches:{logs:bad(logs),pre:bad(pre.reviewedArtifacts),preserved:bad(preserved),asBuilt:bad(built),history:badHistory,original:badOriginal,priorPublication:bad(publicationMap)}};
writeFileSync(e+'/post-review-integrity.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(result.status!=='PASS')process.exitCode=1;
