import fs from 'node:fs';
import crypto from 'node:crypto';
const ev='openspec/changes/add-project-tree-and-shared-journal/evidence/';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const artifacts=read(ev+'ui-final-post-r5-snapshots/reviewed-artifacts.json');
const sources=read(ev+'ui-final-post-r5-snapshots/source-snapshots.json');
for(const [p,v]of Object.entries(sources))if(sha(p)!==v.sha256||sha(v.snapshot)!==v.sha256)throw Error('source/snapshot drift '+p);
for(const n of ['ui-final-post-r5-review.md','ui-final-post-r5-audit.log','ui-final-post-r5-typecheck.log','ui-final-post-r5-focused.log','ui-final-post-r5-integrity.mjs','ui-final-post-r5-snapshots/reviewed-artifacts.json'])artifacts[ev+n]=sha(ev+n);
for(const [p,h]of Object.entries(artifacts))if(!fs.statSync(p).size||sha(p)!==h)throw Error('artifact drift '+p);
for(const n of ['pre-implementation-gate.json','ui-final-post-gate-fail.json'])for(const [p,h]of Object.entries(read(ev+n).reviewedArtifacts))if(sha(p)!==h)throw Error('old report drift '+p);
const verification=[
 {command:'pnpm check:phase-gate',status:'PASS',exitCode:0,execution:'independent-reviewer',log:ev+'ui-final-post-r5-audit.log',qualification:'Read-only safe audit; actual phase:post remains mandatory and was not run by reviewer.'},
 {command:'pnpm typecheck',status:'PASS',exitCode:0,execution:'independent-reviewer',log:ev+'ui-final-post-r5-typecheck.log'},
 {command:'pnpm test tests/unit/project-journal-provider.test.ts tests/unit/project-journal-view-state.test.ts tests/unit/event-fields.test.tsx tests/unit/app-routes.test.ts tests/unit/desktop-policy-close-bounds-zoom.test.ts tests/property/project-capture-invariants.test.ts',status:'PASS',exitCode:0,files:6,tests:50,execution:'independent-reviewer',log:ev+'ui-final-post-r5-focused.log'},
 {command:'node openspec/changes/add-project-tree-and-shared-journal/evidence/ui-final-post-r5-integrity.mjs',status:'PASS',exitCode:0,execution:'independent-reviewer',qualification:'Final schema-aware verification; earlier review-helper array/map authoring error is recorded in narrative, not product RED.'},
 {command:'pnpm package:desktop',status:'PASS',exitCode:0,execution:'root-log-inspected',log:ev+'ui-candidate-r5-package.log',qualification:'Current package precedes full BDD/native PJ37.'},
 {command:'pnpm test:bdd --tags @project-journals',status:'PASS',exitCode:0,scenarios:87,steps:504,execution:'root-log-inspected',log:ev+'ui-candidate-r5-bdd.log'},
 {command:'pnpm test:e2e',status:'PASS',exitCode:0,collected:252,passed:251,skipped:1,retries:0,execution:'root-log-inspected',log:ev+'ui-candidate-r5-web.log',qualification:'One inherited unchanged backlink skip is not passed coverage.'},
 {command:'pnpm test:desktop',status:'PASS',exitCode:0,tests:31,retries:0,execution:'root-log-inspected',log:ev+'ui-candidate-r5-desktop.log'},
 {command:'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/project-journal-provider.test.ts tests/unit/project-journal-view-state.test.ts tests/unit/event-fields.test.tsx tests/unit/app-routes.test.ts tests/unit/desktop-policy-close-bounds-zoom.test.ts tests/property/project-capture-invariants.test.ts tests/property/project-journal-invariants.test.ts tests/property/capture-intent-invariants.test.ts tests/property/workspace-navigation-invariants.test.ts tests/property/workspace-view-state-invariants.test.ts',status:'PASS',exitCode:0,files:10,tests:59,execution:'root-log-inspected',log:ev+'ui-candidate-r5-focused.log'},
 {command:'pnpm verify',status:'PASS',exitCode:0,files:140,tests:610,execution:'root-log-inspected',log:ev+'ui-candidate-r5-verify.log'},
 {command:'pnpm test:parity',status:'PASS',exitCode:0,files:21,tests:41,execution:'root-log-inspected',log:ev+'ui-candidate-r5-parity.log',qualification:'Pinned native mapped observables; retained test-double/product-extension qualifications unchanged.'},
 {command:'pnpm exec openspec validate --all --strict',status:'PASS',exitCode:0,items:30,execution:'root-log-inspected',log:ev+'ui-candidate-r5-strict.log'}
];
const report={gateStatus:'PASS',reviewKind:'fresh-independent-ui07-final-r5-post',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',testFixModel:'GPT-6 (Codex, frontier model family)',changeName:'add-project-tree-and-shared-journal',phase:'07',reviewSession:'/root/project_ui_r5_final_post',reviewedAt:new Date().toISOString(),baselineCommit:'ff007f57ceb98d8781077014dafb220474541412',upstreamCommit:'be800f171172c259d4dd942346e4d247a0783738',preconditions:[
 'Distinct fresh independent read-only context; no source/test/control/planning/docs/baseline/old evidence changes, no delegation, actual phase:post/sync/archive or full/native/browser rerun.',
 'Active phase07 VERIFICATION at fixed base/pin; entire umbrella contracts and relevant canonical invariants assessed; next phase disabled.',
 'Primary repair PRE7e54dcb0 all6008 fingerprints exact; initial independent POST FAIL1cd021e3 all5490 exact; actual repair machine PRE PASS precedes exactly three admitted source deltas.',
 'Final12 source hashes match r5; exactly main.tsx/project-provider.ts/event-card.tsx differ from r2, other9 and effective2531 dependencies exact.',
 'Original1354 manifest and closed query exception, original10 snapshots, route/trust byte-prefixes, supplemental25/21/34/39 and closed query PRE3336/POST4009 verified without weakening evidence.',
 'All21 requirements/60 declarations mapped; original71 examples byte-exact and executed in current87/504 BDD after current portable packaging.',
 'F1 typed owner resolution and F2 meeting-only participants independently assessed with permanent unit/browser RED/green; missing-scope recovery continuation retains same carrier/O/text without mutation or trap.',
 'Independent audit/typecheck/focused50 pass; actual r5 full acceptance/parity/strict logs inspected and qualified; historical failures remain failures.',
 'All522 mutable input snapshots equal reviewed sources before verdict; all nonempty reviewed fingerprints independently recomputed; no future live control/task/docs/report dependencies or self cycles.'
 ],findings:[],resolvedFindings:['F1: current typed project/initiative owner proof; missing/removed/group scope is coherent unavailable, no scoped queries/capture/edit/selection; readonly drafts and deliberate recovery retained.','F2: participant editors only for validated Meeting; Note/Task clean navigation, Meeting UUID edits retained.'],verification,parity:'PASS',openSpecVerify:'PASS',openSpecVerifyQualification:'Independent correctness/completeness/coherence review of21 requirements/60 original declarations/71 original examples. Tasks8.1/8.2 are mandatory lifecycle self-actions, not implementation waivers.',machineGate:'PASS',machineGateQualification:'Independent read-only safe audit PASS; root must verify report integrity then run actual pnpm phase:post before sync/archive.',actualMachinePost:'NOT_RUN_BY_REVIEWER',postconditions:[
 'Independent POST PASS with no unresolved correctness, scope, architecture, test or evidence blocker.',
 'Frozen initial FAIL/primary PRE/closed prerequisite evidence retained exact; final source and all snapshots/artifacts verified zero drift before report write.',
 'Archive eligibility applies to this candidate after root actual machine POST PASS; exact umbrella spec sync/archive and post-closure integrity remain mandatory.',
 'Only8.1/8.2 lifecycle actions remain; no task, required acceptance, upstream baseline or original assertion waiver.',
 'Next phase remains disabled; no archive, sync, transition gate or new phase executed by reviewer.'
 ],archiveAllowed:true,nextPhaseAllowed:false,uiFeatureComplete:true,lifecycleComplete:false,reviewNarrative:ev+'ui-final-post-r5-review.md',sourceSnapshots:ev+'ui-final-post-r5-snapshots/source-snapshots.json',integrity:ev+'ui-final-post-r5-snapshots/integrity.json',snapshotCount:Object.keys(sources).length,reviewedArtifacts:artifacts};
const target=ev+'ui-final-post-r5.json';if(fs.existsSync(target))throw Error('immutable final report exists');
const raw=JSON.stringify(report,null,2)+'\n';fs.writeFileSync(target,raw);fs.writeFileSync(ev+'post-implementation-gate.json',raw);
// Do not compare replaced primary POST to its preserved pre-write snapshot. All immutable
// considered artifacts and prior reports remain directly exact after replacement.
for(const [p,h]of Object.entries(artifacts))if(sha(p)!==h)throw Error('postwrite artifact drift '+p);
for(const n of ['pre-implementation-gate.json','ui-final-post-gate-fail.json'])for(const [p,h]of Object.entries(read(ev+n).reviewedArtifacts))if(sha(p)!==h)throw Error('postwrite historical drift '+p);
console.log(JSON.stringify({gateStatus:report.gateStatus,sha256:sha(target),primaryEqual:sha(target)===sha(ev+'post-implementation-gate.json'),reviewedArtifacts:Object.keys(artifacts).length,snapshots:Object.keys(sources).length,drift:0}));
