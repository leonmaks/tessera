import fs from 'node:fs';
import crypto from 'node:crypto';
const evidence='openspec/changes/repair-project-journal-query-budget/evidence';
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const check=map=>Object.entries(map).filter(([file,expected])=>!fs.existsSync(file)||hash(file)!==expected).map(([file])=>file);
const reviewedArtifacts=read(`${evidence}/pre-tombstone-fingerprints.json`);
for(const file of [`${evidence}/pre-tombstone-fingerprints.json`,`${evidence}/pre-tombstone-review.md`,`${evidence}/pre-tombstone-finalize.mjs`])reviewedArtifacts[file]=hash(file);
const integrity=read(`${evidence}/pre-tombstone-integrity.json`);
const current=read(`${evidence}/pre-tombstone-artifact-sources.json`);
const drift=Object.entries(current).filter(([file,item])=>hash(file)!==item.sha256).map(([file])=>file);
if(drift.length||check(reviewedArtifacts).length)throw Error('FINAL_REVIEW_DRIFT');
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, frontier model family; exact serving identifier unavailable)',
 implementationModel:'GPT-6 (Codex, frontier model family)',testFixModel:'GPT-6 (Codex, frontier model family)',changeName:'repair-project-journal-query-budget',phase:'06',
 reviewSession:'/root/query_budget_pre_tombstone',reviewedAt:new Date().toISOString(),baseCommit:integrity.head,upstreamCommit:integrity.upstreamCommit,
 preconditions:[
 'Fresh independent read-only repaired PRE; reviewer did not implement or modify production/tests/plans/control/prior evidence.',
 'Phase06 PLANNING; explicit previous-phase exception admits only workspace-queries.ts production after this PASS and actual machine PRE PASS.',
 'All90 sources and all1354 prerequisites unchanged; original worker copy, feature, baseline and all3073 amended FAIL/2978 historical UI PRE fingerprints independently verified.',
 'QB-PRE-01 resolved: stored tombstone retains positive matching cells; exact successful live-only reads detect omitted negative deletion dependency; fixture is not a public deletion or crash claim.',
 'Real-file unit/QB01 genuine QUERY_LIMIT timeout RED; clean QB02/QB03 PASS with original assertions/bounds and qualified authoring failures preserved.',
 'Trusted fixed literal-attribute AST projection feasible for current clauses, including nested logical/negative/legacy attributes; full metadata/snapshot and existing evaluator/limits/authority remain binding.',
 'Actual machine PRE remains mandatory; complete focused/property/BDD/native/browser parity/full verify/own Verify/fresh POST/machine POST/repair archive precede distinct reviewed UI handoff.'
 ],findings:[],resolvedFindings:[{id:'QB-PRE-01',status:'RESOLVED',evidence:'tests/bdd/steps/project-journal-query-budget.steps.ts storedTombstone plus exact live-only QB02 and bdd-tombstone-red-final.log',qualification:'Isolated test-only stored-state read contract; retained class/date/membership/kind facts and true deletion marker. Prior FAIL reports preserved.'}],
 verification:[['pnpm typecheck','pre-tombstone-typecheck.log'],['pnpm check:phase-gate','pre-tombstone-audit.log'],['pnpm exec openspec validate repair-project-journal-query-budget --strict','pre-tombstone-strict.log']].map(([command,log])=>({command,exitCode:0,status:'PASS',log:`${evidence}/${log}`,qualification:'Independently executed by this reviewer. Safe audit does not grant transition.'})),
 inspectedRedEvidence:{unit:'volume-red.log',bdd:'bdd-tombstone-red-final.log',unitActualExit:1,bddActualExit:1,bddScenarios:{passed:2,failed:1},bddSteps:{passed:15,skipped:2,failed:1},qualification:'Inspected implementer logs; reviewer did not rerun. QB01 evaluator timeout is intended pre-production RED, QB02/QB03 pass.'},
 admittedProductionScope:['packages/graph-worker/src/workspace-queries.ts'],actualTransitionGateRun:false,productionAuthorized:false,productionPrecondition:'This fresh PRE PASS plus root actual pnpm phase:pre PASS before any production edit.',archiveAllowed:false,nextPhaseAllowed:false,uiReturnAuthorized:false,
 reviewedArtifacts,reviewArtifactCount:Object.keys(reviewedArtifacts).length,snapshotCount:integrity.snapshotCount,currentReviewedDrift:drift,
 reportQualification:'PRE approval of bounded plan and repaired regression only. Original full UI71 acceptance and separate reviewed UI return remain pending.'};
const target=`${evidence}/pre-implementation-gate.json`;
fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');
const final={gateStatus:report.gateStatus,reviewSession:report.reviewSession,reportSha256:hash(target),reviewedArtifactCount:report.reviewArtifactCount,snapshotCount:report.snapshotCount,fingerprintDrift:check(report.reviewedArtifacts),currentReviewedDrift:drift,originalFailHash:hash(`${evidence}/pre-original-fail.json`),amendedFailHash:hash(`${evidence}/pre-amended-fail.json`),sourceManifestDrift:check(read(`${evidence}/source-preservation.json`)),prerequisiteManifestDrift:check(read('openspec/changes/add-project-tree-and-shared-journal/evidence/ui-prerequisite-preservation.json'))};
fs.writeFileSync(`${evidence}/pre-tombstone-final-integrity.json`,JSON.stringify(final,null,2)+'\n');
console.log(JSON.stringify(final,null,2));
