import fs from 'node:fs';
import crypto from 'node:crypto';
const evidence='openspec/changes/repair-project-journal-query-budget/evidence';
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const check=map=>Object.entries(map).filter(([file,expected])=>!fs.existsSync(file)||hash(file)!==expected).map(([file])=>file);
const integrity=read(`${evidence}/post-review-integrity.json`);
const reviewedArtifacts=read(`${evidence}/post-review-fingerprints.json`);
for(const file of [`${evidence}/post-review-fingerprints.json`,`${evidence}/post-review.md`,`${evidence}/post-review-finalize.mjs`])reviewedArtifacts[file]=hash(file);
const current=read(`${evidence}/post-review-artifact-sources.json`);
const currentDrift=Object.entries(current).filter(([file,item])=>!fs.existsSync(file)||hash(file)!==item.sha256).map(([file])=>file);
const pre=read(`${evidence}/pre-implementation-gate.json`);
if(currentDrift.length||check(reviewedArtifacts).length||check(pre.reviewedArtifacts).length||hash(`${evidence}/pre-implementation-gate.json`)!==integrity.preSha256)throw Error('FINAL_INTEGRITY_DRIFT');
const ownChecks=[
 ['pnpm typecheck','post-review-typecheck.log'],
 ['pnpm check:phase-gate','post-review-audit.log'],
 ['pnpm exec openspec validate --all --strict','post-review-strict.log'],
 ['pnpm test tests/unit/project-journal-query-budget.test.ts tests/unit/project-journal-query.test.ts tests/unit/editor-query.test.ts tests/property/workspace-journal-invariants.test.ts','post-review-focused.log']
];
const inspectedChecks=[
 ['pnpm test tests/unit/project-journal-query-budget.test.ts tests/unit/project-journal-query.test.ts tests/unit/editor-query.test.ts tests/property/workspace-journal-invariants.test.ts','focused-query-setup-repair.log'],
 ["pnpm test:bdd --tags '@project-journal-query-budget'",'bdd-green.log'],
 ['pnpm test:parity','parity.log'],
 ['pnpm test:e2e tests/e2e/browser-worker.spec.ts tests/e2e/project-journal-worker.spec.ts','browser-worker.log'],
 ['pnpm verify','verify.log'],
 ['pnpm exec openspec validate --all --strict','strict-all.log'],
 ['pnpm check:phase-gate','audit-verification.log']
];
for(const [,log] of [...ownChecks,...inspectedChecks])if(!/ACTUAL_EXIT=0\s*$/.test(fs.readFileSync(`${evidence}/${log}`,'utf8')))throw Error(`NOT_ACTUAL_PASS ${log}`);
const verification=[...ownChecks.map(([command,log])=>({command,status:'PASS',exitCode:0,log:`${evidence}/${log}`,provenance:'Independent reviewer execution; safe audit is not an actual transition.'})),...inspectedChecks.map(([command,log])=>({command,status:'PASS',exitCode:0,log:`${evidence}/${log}`,provenance:'Inspected implementer execution; reviewer did not rerun this log.'}))];
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, frontier model family; exact serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',testFixModel:'GPT-6 (Codex, frontier model family)',changeName:'repair-project-journal-query-budget',phase:'06',reviewSession:'/root/query_budget_post',reviewedAt:new Date().toISOString(),baseCommit:integrity.head,upstreamCommit:integrity.upstreamCommit,
 preconditions:[
  'Fresh independent read-only POST; reviewer did not implement or modify production/tests/plans/control/prior evidence.',
  'Explicit one-file previous-phase repair admitted by fresh repaired PRE3336 fingerprints and inspected actual machine PRE EXIT0 before production.',
  'Frozen baseline/pin, old sources/manifests/FAIL history/reports/specs/fixtures/assertions/bounds and partial UI preserved except exactly the admitted worker delta.',
  'Private fixed-AST column projection only; full metadata/snapshot and existing Datalog/resource/authority contracts remain binding.',
  'Current source and evidence frozen; qualified fixture-only tombstone and new QB01 setup boundary correction independently assessed.'
 ],findings:[],resolvedFindings:[{id:'QB-PRE-01',status:'RESOLVED',qualification:'Retained-fact stored tombstone tests negative deletion dependency; no native/public deletion or crash claim.'}],
 verification,parity:'PASS',openSpecVerify:'PASS',openSpecVerifyEvidence:`${evidence}/openspec-verify-final.md`,machineGate:'PASS',machineGateQualification:'Independent safe audit PASS; actual pnpm phase:post was not run by this reviewer and remains mandatory before archive.',archiveAllowed:true,archiveQualification:'Reviewer archive eligibility for this repair only, conditional on actual machine POST PASS; no spec sync. CURRENT_PHASE archive permission remains false until operator lifecycle action.',actualTransitionGateRun:false,actualMachinePostRun:false,nextPhaseAllowed:false,uiReturnAuthorized:false,
 postconditions:[
  'Only approved workspace-queries.ts production changed; all current literal clause dependencies including nested negatives/legacy facts are conservatively retained.',
  'Entity UUIDs/values and full authoritative metadata/snapshot preserved; Datalog still selects rows; no write/cache/authority/schema/protocol/dependency/public-engine/limit change.',
  'New QB01 setup moved to beforeAll60000 while subject5000ms and engine100ms remain unchanged; original workload and exact expected results preserved.',
  'Independent focused12/typecheck/strict31/safeaudit PASS; inspected BDD3/18, native/full parity41/21, real OPFS3/no retries, serial verify597/140 and strict31 actual EXIT0.',
  'Repaired PRE3336 and original/amended FAIL fingerprints intact; original90/1354 manifests and UI PRE each have only authorized worker live drift, with original worker hash proven.',
  '674 mutable current artifacts captured as immutable snapshots; simultaneous PRE/POST hashes and current-to-snapshot integrity verified with no drift.',
  'Lifecycle3.1 awaits actual machine POST; repair-only archive after gate, then separately reviewed UI handoff retaining original history; no UI completion or automatic return.'
 ],
 evidenceQualifications:{finiteWorkload:'Concrete38 project nodes/36 meetings, not upstream performance certification or universal throughput.',tombstone:'Isolated stored-state read fixture, no public event-delete/native deletion/crash claim.',parity:'Existing pinned native mappings plus explicitly qualified compatible:false/test-double evidence.',browser:'Actual Edge/WASM/OPFS worker; no claim of new production React OPFS UI or full native Electron acceptance.',failedAttempts:'Original authoring/cardinality/query-budget RED and focused-green EXIT1 remain unchanged; only successful final runs counted.',reviewCapture:'Initial reviewer script assumed zero historical UI live drift; original script preserved, corrected check requires exactly admitted worker delta and saved original hash.'},
 admittedProductionScope:['packages/graph-worker/src/workspace-queries.ts'],workerSha256:integrity.currentWorkerSha256,previousWorkerSha256:integrity.originalWorkerSha256,historicalUiPreLiveDrift:integrity.uiPreDrift,sourceManifestLiveDrift:integrity.sourceDrift,prerequisiteManifestLiveDrift:integrity.prerequisiteDrift,
 reviewedArtifacts,reviewArtifactCount:Object.keys(reviewedArtifacts).length,snapshotCount:integrity.snapshotCount,currentReviewedDrift:currentDrift,reportQualification:'Bounded implementation-only repair POST; all original71/remaining umbrella UI/editor/recovery/native Electron/package acceptance remains pending.'};
const target=`${evidence}/post-implementation-gate.json`;
if(fs.existsSync(target))throw Error('POST_REPORT_NOT_NEW');
fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');
const final={gateStatus:report.gateStatus,reviewSession:report.reviewSession,reportSha256:hash(target),reviewArtifactCount:report.reviewArtifactCount,snapshotCount:report.snapshotCount,postFingerprintDrift:check(report.reviewedArtifacts),preSha256:hash(`${evidence}/pre-implementation-gate.json`),preFingerprintCount:Object.keys(pre.reviewedArtifacts).length,preFingerprintDrift:check(pre.reviewedArtifacts),currentReviewedDrift:currentDrift,workerSha256:integrity.currentWorkerSha256,originalFailSha256:hash(`${evidence}/pre-original-fail.json`),amendedFailSha256:hash(`${evidence}/pre-amended-fail.json`)};
if(final.postFingerprintDrift.length||final.preFingerprintDrift.length)throw Error('POST_FINAL_DRIFT');
fs.writeFileSync(`${evidence}/post-review-final-integrity.json`,JSON.stringify(final,null,2)+'\n');
console.log(JSON.stringify(final,null,2));
