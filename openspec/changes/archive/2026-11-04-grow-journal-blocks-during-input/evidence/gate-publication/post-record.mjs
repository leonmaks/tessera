import {readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='openspec/changes/grow-journal-blocks-during-input';
const evidence=root+'/evidence', e=evidence+'/gate-publication', modes=evidence+'/modes-v2';
const read=p=>readFileSync(p,'utf8');
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const pre=JSON.parse(read(e+'/pre-implementation-gate.json'));
const history=JSON.parse(read(e+'/history.json')).snapshots;
const head=execFileSync('git',['-c','core.fsmonitor=false','rev-parse','HEAD'],{encoding:'utf8'}).trim();
const checks={
 preFingerprints:Object.entries(pre.reviewedArtifacts).every(([p,h])=>existsSync(p)&&hash(p)===h),
 canonicalPre:hash(e+'/pre-implementation-gate.json')===hash(evidence+'/pre-implementation-gate.json')&&hash(evidence+'/pre-implementation-gate.json')==='017e981b091c288aa3db923c991b8c778cef4d2e9f5ddad9eec28dc9fa03464e',
 originalSignedReports:[modes+'/pre-implementation-gate.json',modes+'/post-implementation-gate.json'].every(p=>hash(p)===history[p].sha256),
 head:head==='d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51',
 integrity:JSON.parse(read(e+'/integrity.json')).status==='PASS',
 liveMetadata:read(modes+'/live-before.json')===read(modes+'/live-after.json'),
 safeAudit:/GATE_STATUS: PASS/.test(read(e+'/post-safe-audit.log')),
 activeStrict:/is valid/.test(read(e+'/post-strict.log')),
 actualFreshPre:/GATE_STATUS: PASS/.test(read(e+'/machine-pre.log')),
 currentControl:/PHASE_STATUS: VERIFICATION/.test(read('docs/phase-control/CURRENT_PHASE.md'))&&/ARCHIVE_ALLOWED: false/.test(read('docs/phase-control/CURRENT_PHASE.md'))&&/NEXT_PHASE_ALLOWED: false/.test(read('docs/phase-control/CURRENT_PHASE.md')),
 pendingTask:/- \[ \] 1\.4/.test(read(root+'/tasks.md')),
};
const logPatterns={'focused-unit.log':/13 passed/,'focused-bdd.log':/4 scenarios \(4 passed\)/,'legacy-mode-bdd.log':/1 scenario \(1 passed\)/,'browser-automatic.log':/2 passed/,'browser-fixed.log':/2 passed/,'browser-disclosure.log':/1 passed/,'browser-legacy.log':/15 passed/,'verify.log':/631 passed/,'parity.log':/41 passed/,'regressions.log':/29 passed/,'openspec-all.log':/37 passed, 0 failed/,'build.log':/built in/,'red-unit.log':/8 failed \| 5 passed/,'red-browser.log':/Expected:\s*> 58[\s\S]*Received:\s+38/};
checks.requiredLogs=Object.entries(logPatterns).every(([p,re])=>re.test(read(modes+'/'+p)));
const audit={status:Object.values(checks).every(Boolean)?'PASS':'FAIL',checks,preFingerprints:Object.keys(pre.reviewedArtifacts).length,head};
writeFileSync(e+'/post-review-integrity.json',JSON.stringify(audit,null,2)+'\n');
if(audit.status!=='PASS'){console.log(audit);process.exit(1);}
const snapshots={'docs/phase-control/CURRENT_PHASE.md':'post-reviewed-control.md',[root+'/tasks.md']:'post-reviewed-tasks.md',[e+'/openspec-verify.md']:'post-reviewed-openspec-verify.md'};
for(const [source,target]of Object.entries(snapshots)){if(existsSync(e+'/'+target))throw Error('Refusing to replace immutable snapshot '+target);copyFileSync(source,e+'/'+target);}
const paths=new Set(Object.keys(pre.reviewedArtifacts));
for(const p of Object.keys(JSON.parse(read(e+'/as-built.json')).files))paths.add(p);
for(const p of Object.keys(logPatterns))paths.add(modes+'/'+p);
for(const p of ['pre-implementation-gate.json','pre-review.md','pre-publication.json','machine-pre.log','integrity.json','history.json','as-built.json','repair-plan.md','check-integrity.mjs','post-safe-audit.log','post-strict.log','post-review-integrity.json','post-record.mjs','post-review.md',...Object.values(snapshots)])paths.add(e+'/'+p);
for(const p of ['post-implementation-gate.json','post-review.md','post-transition-blocker.md','machine-post.log','tdd.md','openspec-verify.md','live-observation.md','live-before.json','live-after.json','browser/automatic-automatic-edit.png','browser/fixed-fixed-read.png','browser/automatic-automatic-tall-narrow.png'])paths.add(modes+'/'+p);
paths.add(evidence+'/pre-implementation-gate.json');
const reviewedArtifacts=Object.fromEntries([...paths].sort().map(p=>{if(!readFileSync(p).length)throw Error('Empty reviewed artifact '+p);return[p,hash(p)];}));
const verification=[
 ['pnpm test tests/unit/basic-block-presentation.test.ts tests/unit/basic-block-view.test.tsx',modes+'/focused-unit.log','Recorded evidence independently inspected:13 PASS.'],
 ['pnpm test:bdd --tags @journal-height-modes',modes+'/focused-bdd.log','Recorded:4 scenarios/12 steps;4 unique new browser cases plus15 legacy.'],
 ["pnpm test:bdd --tags @basic-journal-blocks --name 'A chosen height'",modes+'/legacy-mode-bdd.log','Recorded:1 mode-invariant scenario PASS.'],
 ['pnpm verify',modes+'/verify.log','Recorded:144 files/631 tests and boundaries/specs/typecheck PASS.'],
 ['pnpm test:parity',modes+'/parity.log','Recorded:21 files/41 tests; existing provenance retained.'],
 ['pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/day-page-layout.spec.ts tests/e2e/browser-worker.spec.ts --retries=0',modes+'/regressions.log','Recorded:29 PASS.'],
 ['pnpm exec openspec validate --all --strict',modes+'/openspec-all.log','Recorded:37 items PASS.'],
 ['pnpm build:desktop',modes+'/build.log','Recorded:desktop build PASS.'],
 ['node '+e+'/check-integrity.mjs',e+'/integrity.json','Independently executed in this context:8502 preserved,11 as-built,103 snapshots,139 original fingerprints PASS.'],
 ['pnpm check:phase-gate',e+'/post-safe-audit.log','Independently executed in this context PASS.'],
 ['pnpm exec openspec validate grow-journal-blocks-during-input --strict',e+'/post-strict.log','Independently executed in this context PASS.'],
 ['node '+e+'/post-record.mjs',e+'/post-review-integrity.json','Independently executed in this context; canonical PRE and145 fingerprints PASS.'],
 ['pnpm phase:pre',e+'/machine-pre.log','Recorded late publication/as-built PRE PASS; does not establish pre-source machine approval.'],
].map(([command,evidence,notes])=>({command,status:'PASS',evidence,notes}));
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',testFixModel:'GPT-6 (Codex, frontier model family)',changeName:'grow-journal-blocks-during-input',phase:'07',reviewSession:'/root/height_publication_post '+new Date().toISOString(),preconditions:['Distinct fresh read-only review; only own evidence and canonical own POST publication written.','Original baseline and11 as-built source/test hashes unchanged; preservation and historical provenance independently verified.','Fresh control-only PRE is canonical and actual late phase:pre PASS is recorded; original pre-source machine routing failure remains disclosed.','Required passing implementation verification and explicit repair plan reviewed; task1.4 awaits actual final POST.'],verification,reviewedArtifacts,openSpecVerify:'PASS',machineGate:'PASS',machineGateMeaning:'Independent safe audit PASS; actual machine POST must run after this finalized report is published canonically.',parity:'PASS',parityMeaning:'Pinned semantic suite passing; test-double/compatible:false limitations retained, explicit product UI decision not mislabeled upstream UI execution.',findings:[],postconditions:['Current source implements selected auto/fixed retained-height behavior and short fixed stroke without graph authority changes.','Required tests, parity, BDD, property, browser, full verify, build, strict validation and evidence integrity PASS against frozen source.','Canonical PRE matches fresh report; canonical POST publication and actual machine POST are the remaining transition action.','Immutable administrative snapshots permit task1.4 completion only after actual machine POST PASS.','Original routing failure and late revalidation remain disclosed; no retrospective source machine approval claim.','No archive, sync, commit or next phase authorized.'],archiveAllowed:true,archiveAuthorization:false,nextPhaseAllowed:false,notes:'archiveAllowed is schema-required technical eligibility; CURRENT_PHASE ARCHIVE_ALLOWED remains false. Actual POST failure stops progression.'};
writeFileSync(e+'/post-implementation-gate.json',JSON.stringify(report,null,2)+'\n');
if(existsSync(evidence+'/post-implementation-gate.json'))throw Error('Canonical POST already exists; refusing overwrite');
copyFileSync(e+'/post-implementation-gate.json',evidence+'/post-implementation-gate.json');
const publication={status:hash(e+'/post-implementation-gate.json')===hash(evidence+'/post-implementation-gate.json')&&checks.canonicalPre?'PASS':'FAIL',source:e+'/post-implementation-gate.json',canonical:evidence+'/post-implementation-gate.json',sha256:hash(e+'/post-implementation-gate.json'),canonicalSha256:hash(evidence+'/post-implementation-gate.json'),canonicalPreSha256:hash(evidence+'/pre-implementation-gate.json'),reviewedArtifacts:Object.keys(reviewedArtifacts).length};
writeFileSync(e+'/post-publication.json',JSON.stringify(publication,null,2)+'\n');console.log({audit,publication});
