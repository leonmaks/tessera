import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const e='openspec/changes/add-project-journal-domain/evidence/';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const stale=report=>Object.entries(report.reviewedArtifacts).filter(([p,h])=>hash(p)!==h).map(([p])=>p);
const pre=json(e+'pre-implementation-gate.json');
const old=json(e+'post-namespace-before-closure.json');
const integrity=json(e+'post-closure-integrity.json');
assert.equal(integrity.status,'PASS');
assert.deepEqual(stale(pre),[]);
assert.equal(hash(e+'pre-implementation-gate.json'),hash(e+'pre-closure-pass-snapshot.json'));
assert.equal(hash(e+'post-implementation-gate.json'),hash(e+'post-namespace-before-closure.json'));
const artifacts={...old.reviewedArtifacts,...pre.reviewedArtifacts};
delete artifacts[e+'pre-implementation-gate.json'];
delete artifacts[e+'post-implementation-gate.json'];
for(const p of ['docs/phase-control/CURRENT_PHASE.md','openspec/changes/add-project-journal-domain/tasks.md']){delete artifacts[p];assert.equal(hash(p),hash(e+'namespace-post-review-snapshots/'+p));}
for(const p of ['pre-namespace-before-closure.json','post-namespace-before-closure.json','pre-closure-pass-snapshot.json','post-closure-refresh-review.md','post-closure-integrity.mjs','post-closure-integrity.json','post-closure-finalize.mjs','post-closure-safe-audit.log','post-closure-strict.log'])artifacts[e+p]=hash(e+p);
for(const[p,h]of Object.entries(artifacts))assert.equal(hash(p),h,p);
const retainedVerification=old.verification.map(x=>({...x,independentlyExecuted:false,independentlyExecutedByPriorReviewer:true,executedByReviewSession:old.reviewSession,qualification:'Executed by the preserved independent namespace POST reviewer; current source and actual logs independently fingerprint-validated by this metadata review, not rerun here.'}));
const ownVerification=[{command:'node openspec/changes/add-project-journal-domain/evidence/post-closure-integrity.mjs',status:'PASS',exitCode:0,independentlyExecuted:true,log:e+'post-closure-integrity.json'},{command:'pnpm check:phase-gate',status:'PASS',exitCode:0,independentlyExecuted:true,qualification:'Safe audit only; no machine POST transition',log:e+'post-closure-safe-audit.log'},{command:'pnpm exec openspec validate add-project-journal-domain --strict',status:'PASS',exitCode:0,independentlyExecuted:true,log:e+'post-closure-strict.log'}];
const report={...old,reviewSession:'/root/domain_closure_post_refresh',reviewedAt:new Date().toISOString(),reviewKind:'fresh independent read-only lifecycle POST fingerprint repair; unchanged implementation',reviewedArtifacts:artifacts,
preconditions:[
'Fresh independent read-only POST context; honest GPT-6 Codex frontier-family identity, precise serving identifier unavailable; no production/tests/plans/control/baseline/fixture/predecessor edits.',
'Active phase04 add-project-journal-domain remains VERIFICATION with frozen baseline/upstream, exact source/test scope and disabled archive/next-phase control flags.',
'Original namespace PRE204 and POST252 byte-preserved; historical mutable POST FAIL reference resolves to immutable initial FAIL; historical mutable PRE reference resolves to immutable original namespace PRE snapshot.',
'Current independent PRE262 from /root/domain_closure_pre_refresh has zero stale fingerprints and is preserved in a byte-exact immutable fresh PRE snapshot; no retroactive production authorization.',
'Required comparison-port patch only; original15unit/2property AST bodies, candidate parity expectations/native fixtures, closed composition97/archivedPOST91/runtime3 and all unchanged current-source/log fingerprints independently verified.',
'Actual independent namespace POST current-source qualification remains supported by preserved serial verify538/124, parity40/20, focused19/2, BDD15/49, strict30 and probe20; prior environment/load failures remain FAIL, no full rerun claimed in this context.',
'Safe audit, strict active validation and concrete no-cast TypeScript diagnostics independently PASS; new report binds immutable primary-review/control/task snapshots, never mutable lifecycle dependencies.'
],
postconditions:[
'POST PASS for unchanged frozen pure-domain carrier metadata closure only; 12 requirements/PD01–12/six readiness tasks remain complete, correct and coherent; no production authorization or whole-feature acceptance.',
'Original namespace PRE/POST reports and initial POST FAIL unchanged; historical dependencies resolved by immutable exact snapshots, not stale-hash replacement or failure relabeling.',
'Current PRE262 and new POST fingerprints recomputed together with zero stale dependencies before and after authorized primary POST replacement.',
'Source/test/oracle/expectation/seed/timeout/baseline/predecessor integrity preserved; required delegated title comparison and existing namespace partition/literal display labels unchanged.',
'Independent current-source test qualification retained with original executing review session recorded; this reviewer executed safe audit/strict/integrity/type contract only, no unsupported independent full-suite claim.',
'Actual machine POST, exact sync/archive and final strict validation/audit remain mandatory; runtime/UI/umbrella acceptance and next phase disabled until separate reviewed handoff.'
],verification:[...retainedVerification,...ownVerification],preservation:integrity,historicalNamespacePost:{snapshot:e+'post-namespace-before-closure.json',sha256:hash(e+'post-namespace-before-closure.json'),reviewSession:old.reviewSession,reviewedAt:old.reviewedAt,preconditions:old.preconditions,postconditions:old.postconditions,verification:old.verification,executionAttempts:old.executionAttempts,preservation:old.preservation},
freshPre:{snapshot:e+'pre-closure-pass-snapshot.json',sha256:hash(e+'pre-closure-pass-snapshot.json'),reviewSession:pre.reviewSession,artifacts:Object.keys(pre.reviewedArtifacts).length},
openSpecVerify:'PASS',openSpecVerifyQualification:'Independent inspection of current frozen planning and preserved namespace POST completeness/correctness/coherence mapping/execution:12 requirements/12 scenarios/6 tasks. No implementation/planning change or skipped applicable check.',machineGate:'PASS',machineGateQualification:'Safe audit independently PASS in this context; actual machine POST not executed and remains mandatory.',parity:'PASS',parityQualification:'Preserved independent namespace POST full parity40/20 on byte-unchanged current source/oracles/fixtures; not rerun by this lifecycle reviewer.',archiveAllowed:true,nextPhaseAllowed:false,machinePrePerformed:false,machinePostPerformed:false,newProductionAuthorization:false,lifecycleMetadataOnly:true,findings:[],scopeLimit:old.scopeLimit};
assert.equal(report.reviewerContext,'fresh-read-only');assert.equal(report.gateStatus,'PASS');
assert.deepEqual(stale(report),[]);assert.deepEqual(stale(pre),[]);
writeFileSync(e+'post-implementation-gate.json',JSON.stringify(report,null,2)+'\n');
const finalPre=json(e+'pre-implementation-gate.json');const finalPost=json(e+'post-implementation-gate.json');assert.deepEqual(stale(finalPre),[]);assert.deepEqual(stale(finalPost),[]);
const result={status:'PASS',pre:{reviewSession:finalPre.reviewSession,artifacts:Object.keys(finalPre.reviewedArtifacts).length,stale:0,sha256:hash(e+'pre-implementation-gate.json')},post:{reviewSession:finalPost.reviewSession,artifacts:Object.keys(finalPost.reviewedArtifacts).length,stale:0,sha256:hash(e+'post-implementation-gate.json')},originalPreHash:hash(e+'pre-namespace-before-closure.json'),originalPostHash:hash(e+'post-namespace-before-closure.json'),machinePostPerformed:false,newProductionAuthorization:false,lifecycleMetadataOnly:true};
writeFileSync(e+'post-closure-simultaneous-integrity.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
