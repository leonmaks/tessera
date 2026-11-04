import {readFileSync,writeFileSync,copyFileSync,mkdirSync,readdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const root='openspec/changes/unify-block-move-shortcuts',e=root+'/evidence',session='2026-10-19-/root/navigation_repaired_post';
const json=p=>JSON.parse(readFileSync(p,'utf8')),sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const integrity=json(e+'/repaired-post-integrity-checks.json'),repair=json(e+'/integrity-repair-manifest.json'),pre=json(e+'/pre-implementation-gate.json');
if(integrity.status!=='PASS')throw Error('Integrity audit must PASS');
for(const [p,h]of Object.entries(pre.reviewedArtifacts))if(sha(p)!==h)throw Error('PRE stale: '+p);
for(const [p,h]of Object.entries(repair.frozenImplementation))if(sha(p)!==h)throw Error('Final implementation changed: '+p);
for(const v of Object.values(repair.snapshots))if(sha(v.snapshot)!==v.sha256)throw Error('Historical checkpoint changed: '+v.snapshot);
if(sha(e+'/post-implementation-gate.json')!==repair.snapshots[e+'/post-implementation-gate.json'].sha256)throw Error('Original active FAIL must still equal preserved bytes');
const verification=[
 {command:'pnpm check:phase-gate',status:'PASS',execution:'independent review',evidence:e+'/repaired-post-audit.log'},
 {command:'pnpm exec openspec validate --all --strict',status:'PASS',execution:'independent review',evidence:e+'/repaired-post-strict.log'},
 {command:'pnpm check:boundaries',status:'PASS',execution:'independent review',evidence:e+'/repaired-post-boundaries.log'},
 {command:'pnpm typecheck',status:'PASS',execution:'independent review',evidence:e+'/repaired-post-typecheck.log'},
 {command:'git -c core.fsmonitor=false -c core.longpaths=true -c core.whitespace=cr-at-eol diff --check',status:'PASS',execution:'independent review',evidence:e+'/repaired-post-whitespace-longpaths.log'},
 {command:'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/block-actions.test.ts tests/unit/block-reorder-actions.test.ts tests/unit/block-move-shortcuts.test.ts tests/unit/block-navigation.test.ts tests/property/block-actions.test.ts tests/property/block-reorder-actions.test.ts tests/property/block-move-shortcuts.test.ts tests/property/block-navigation.test.ts tests/unit/block-actions-menu.test.tsx',status:'PASS',execution:'independent review',result:'9 files,21 tests',evidence:e+'/repaired-post-focused-direct.log'},
 {command:'elevated unchanged runtime/property/gate diagnostics with workspace TEMP; seven files excluding launcher',status:'PASS',execution:'independent review',result:'7 files,44 tests; separate launcher environment failure retained',evidence:e+'/repaired-post-environment-recheck.log'},
 {command:'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/portable-launchers.test.ts --maxWorkers=1; elevated, workspace TEMP, discovered D: Git usr/bin on PATH',status:'PASS',execution:'independent review',result:'1 file,6 tests',evidence:e+'/repaired-post-launcher-correct-environment.log'},
 {command:'node openspec/changes/unify-block-move-shortcuts/evidence/repaired-post-audit.mjs',status:'PASS',execution:'independent review',evidence:e+'/repaired-post-integrity-checks.json'},
 {command:'pnpm verify',status:'PASS',execution:'retained implementer final acceptance inspected independently on exact frozen source',result:'171 files,694 tests',evidence:e+'/verify-final.log'},
 {command:'affected Playwright editor/browser-worker suite --retries=0',status:'PASS',execution:'retained implementer final acceptance inspected independently',result:'77 cases',evidence:e+'/browser-final.log'},
 {command:'isolated movement Cucumber feature with real browser checks',status:'PASS',execution:'retained implementer final acceptance inspected independently',result:'1 scenario,3 steps;3 browser cases',evidence:[e+'/bdd-final.log',e+'/bdd-browser.log']},
 {command:'isolated navigation Cucumber feature with real browser checks',status:'PASS',execution:'retained implementer final acceptance inspected independently',result:'1 scenario,3 steps;5 browser cases',evidence:[e+'/bdd-navigation-final.log',e+'/bdd-navigation-browser.log']},
 {command:'pnpm test:parity',status:'PASS',execution:'retained implementer final acceptance inspected independently',result:'22 files,42 tests; explicit test-double provenance retained',evidence:e+'/parity-final.log'},
 {command:'pnpm build:desktop and isolated offline built desktop smoke',status:'PASS',execution:'retained implementer final acceptance inspected independently; final images directly viewed by reviewer',evidence:[e+'/build-final.log',e+'/desktop-smoke.log',e+'/desktop-smoke.json',e+'/desktop-unified-shortcuts.png',e+'/desktop-unified-shortcuts-narrow.png']}
];
const reviewChecks={reviewSession:session,status:'PASS',verification,integrity:e+'/repaired-post-integrity-checks.json',findings:[],visualInspection:{status:'PASS',method:'view_image of both final images',artifacts:[e+'/desktop-unified-shortcuts.png',e+'/desktop-unified-shortcuts-narrow.png']},retainedFailedAttempts:[{evidence:e+'/repaired-post-whitespace.log',reason:'Missing core.longpaths; corrected invocation PASS'},{evidence:e+'/repaired-post-focused.log',reason:'Erroneous literal -- caused unfiltered run; interrupted, not certified'},{evidence:e+'/repaired-post-environment-diagnosis.log',reason:'Default sandbox local HTTP EACCES; elevated unchanged checks PASS'},{evidence:e+'/repaired-post-environment-recheck.log',reason:'47 passed/3 launcher failures with guessed C: Git path; all non-launcher cases PASS, discovered D: shell launcher recheck6 PASS'}]};
writeFileSync(e+'/repaired-post-review-checks.json',JSON.stringify(reviewChecks,null,2)+'\n');
const administrative=['docs/phase-control/CURRENT_PHASE.md',root+'/tasks.md',e+'/status.json',e+'/apply-progress.json',e+'/navigation-status.json',e+'/navigation-apply.json',e+'/verification-status.json',e+'/verification-apply.json',e+'/openspec-verification.md'];
const snapshots={};for(const p of administrative){const snapshot=e+'/repaired-post-snapshots/'+p;mkdirSync(dirname(snapshot),{recursive:true});copyFileSync(p,snapshot);snapshots[p]={snapshot,sha256:sha(snapshot)};}
const manifest={reviewSession:session,snapshots,frozenImplementation:repair.frozenImplementation,historicalBindings:integrity.historicalBindings,closureAllowance:'After actual phase:post, update only task3.2 and administrative progress/verification records honestly, then final safe audit; control may record POST_VERIFIED while archive/next phase stay disabled. No source/test/planning/stable evidence edits.'};
writeFileSync(e+'/repaired-post-snapshot-manifest.json',JSON.stringify(manifest,null,2)+'\n');
const reviewedArtifacts={...pre.reviewedArtifacts};
for(const p of administrative)delete reviewedArtifacts[p];
for(const v of Object.values(snapshots))reviewedArtifacts[v.snapshot]=v.sha256;
for(const entry of readdirSync(e,{withFileTypes:true})){const p=e+'/'+entry.name;if(!entry.isFile()||administrative.includes(p)||p===e+'/post-implementation-gate.json')continue;reviewedArtifacts[p]=sha(p);}
for(const [p,h]of Object.entries(reviewedArtifacts))if(sha(p)!==h)throw Error('Final fingerprint stale: '+p);
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, frontier model family; exact serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',changeName:'unify-block-move-shortcuts',phase:'07',reviewSession:session,baseCommit:'7f9417daae5af705e33eb17386fe169251679c41',upstreamCommit:'be800f171172c259d4dd942346e4d247a0783738',reviewedArtifacts:Object.fromEntries(Object.entries(reviewedArtifacts).sort(([a],[b])=>a.localeCompare(b))),preconditions:[
 'Fresh independent read-only context reviewed policies/specs/plan/baseline/code/tests, actual machine schema, final acceptance provenance and final images with honest frontier-family identity.',
 'Original rejected POST and extended PRE preserved exactly; active fresh PRE379 and actual evidence-repair PRE transition PASS, with historical authorization before implementation independently verified.',
 'Exact previously authorized baseline00c2 to finald182 one-line inherited fixture transformation; all17 final source/test and255 read-only paths unchanged.',
 'All379 active PRE hashes,14 repair/12 horizontal/8 navigation/7 original copies and historical292/329/253 bindings independently recomputed PASS; base/upstream unchanged.',
 'Functional verification PASS and task3.2 administrative POST/actual gate/final audit tail remains pending; nine mutable admin files bound through immutable review snapshots.'
],verification,openSpecVerify:'PASS',machineGate:'PASS',parity:'PASS',archiveAllowed:true,operationalArchiveAllowed:false,nextPhaseAllowed:false,postconditions:[
 'No blocking correctness, authority, scope, provenance or evidence integrity findings. Exactly two approved production files; renderer navigation remains local over immutable worker projections with semantic save/settle.',
 'Permanent UM01–03/BN01–05 scenarios, fixed-seed properties, real browser/BDD and held-success/held-rejection regressions cover requested behavior without assertion/fixture weakening.',
 'Independent safe/strict/boundaries/typecheck/whitespace/focused21 PASS; environmental attempts preserved and resolved on unchanged tests with correct permissions/shell path.',
 'Final verify694/browser77/parity42/two real BDD/build/offline desktop acceptance inspected against unchanged final17; existing test-double/compatible:false provenance retained, no new executable upstream UI parity claimed.',
 'Both final screenshots directly inspected. No normal app/profile/draft interaction or restart, code/test/planning changes, actual phase:post, commit or archive performed by reviewer.',
 'Technical POST eligibility only: implementer still runs actual phase:post, honest administrative task3.2 closure and final safe audit. Operational archive/next phase remain false. Mutable admin live paths and active POST/self are not direct hash bindings.'
],findings:[],historicalFailedPostReport:repair.snapshots[e+'/post-implementation-gate.json'].snapshot,reviewReport:e+'/repaired-post-review.md',reviewChecks:e+'/repaired-post-review-checks.json',snapshotManifest:e+'/repaired-post-snapshot-manifest.json',actualPhasePostRunByReviewer:false};
writeFileSync(e+'/post-implementation-gate.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:'PASS',reviewedArtifactCount:Object.keys(reviewedArtifacts).length,administrativeSnapshots:Object.keys(snapshots).length,finalImplementationCount:Object.keys(repair.frozenImplementation).length},null,2));
