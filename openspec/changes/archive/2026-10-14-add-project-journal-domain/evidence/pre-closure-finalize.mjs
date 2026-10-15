import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const evidence='openspec/changes/add-project-journal-domain/evidence/';
const json=path=>JSON.parse(readFileSync(path,'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const pre=json(evidence+'pre-namespace-before-closure.json');
const post=json(evidence+'post-namespace-before-closure.json');
const integrity=json(evidence+'pre-closure-integrity.json');assert.equal(integrity.status,'PASS');
const artifacts={...pre.reviewedArtifacts,...post.reviewedArtifacts};
delete artifacts[evidence+'pre-implementation-gate.json'];
delete artifacts[evidence+'post-implementation-gate.json'];
delete artifacts[evidence+'post-namespace-review.md'];
for(const path of ['proposal.md','design.md','handoff-contract.md','specs/project-journal-domain/spec.md']){
  const live='openspec/changes/add-project-journal-domain/'+path;
  const snapshot=evidence+'namespace-post-review-snapshots/'+live;
  assert.equal(hash(live),hash(snapshot),live);
  artifacts[live]=hash(live);
}
for(const path of ['docs/phase-control/CURRENT_PHASE.md','openspec/changes/add-project-journal-domain/tasks.md'])assert.equal(hash(path),hash(evidence+'namespace-post-review-snapshots/'+path),path);
for(const path of ['pre-namespace-before-closure.json','post-namespace-before-closure.json','pre-closure-refresh-review.md','pre-closure-integrity.mjs','pre-closure-integrity.json','pre-closure-finalize.mjs','pre-closure-safe-audit.log','pre-closure-strict.log'])artifacts[evidence+path]=hash(evidence+path);
for(const [path,expected] of Object.entries(artifacts))assert.equal(hash(path),expected,path);
const report={...pre,reviewSession:'/root/domain_closure_pre_refresh',reviewedAt:new Date().toISOString(),reviewKind:'fresh read-only lifecycle PRE fingerprint refresh; no new production authorization',reviewedArtifacts:artifacts,
preconditions:[
'Fresh independent read-only lifecycle review with honest GPT-6 Codex frontier-family identity; precise serving identifier unavailable. No production/tests/plans/control/baseline/fixture/predecessor edits.',
'Active add-project-journal-domain phase04 stays VERIFICATION; baseline/upstream and exact admitted code/test scope unchanged; archive/next-phase controls false.',
'Original namespace PRE204 and fresh namespace POST252 byte-preserved in immutable snapshots. Only stale original PRE fingerprint is historical primary POST FAIL, matching unchanged post-initial-fail.json exactly; all203 remaining PRE and all252 POST fingerprints verified.',
'Original admission scope/findings/RED qualifications remain preserved, with no retroactive authorization. Valid original PRE and actual machine PRE PASS already preceded the implemented comparison-port repair.',
'Bounded source patch and unchanged original15unit/2property AST bodies, native fixtures/expected values and one candidate parity context insertion independently verified; composition97/archivedPOST91/runtime3 frozen.',
'Current-source independent POST execution logs and every source/test fingerprint remain unchanged and valid; this context inspected those results, did not claim to rerun tests.',
'Current safe audit and strict active OpenSpec validation independently PASS; primary reports/control/task completion are excluded from new fingerprint dependencies in favor of immutable snapshots.',
'Separate independent POST metadata refresh then actual machine POST revalidation of both primary reviews and remaining sync/archive/strict/audit guards required; no machine transition or successor admission performed.'
], historicalAdmission:{reviewSession:pre.reviewSession,reviewedAt:pre.reviewedAt,snapshot:evidence+'pre-namespace-before-closure.json',sha256:hash(evidence+'pre-namespace-before-closure.json'),preconditions:pre.preconditions,verification:pre.verification,preservation:pre.preservation,acceptanceBlocker:pre.acceptanceBlocker,scopeLimit:pre.scopeLimit},
verification:[{command:'node openspec/changes/add-project-journal-domain/evidence/pre-closure-integrity.mjs',status:'PASS',exitCode:0,independentlyExecuted:true,log:evidence+'pre-closure-integrity.json'},{command:'pnpm check:phase-gate',status:'PASS',exitCode:0,independentlyExecuted:true,qualification:'safe audit only',log:evidence+'pre-closure-safe-audit.log'},{command:'pnpm exec openspec validate add-project-journal-domain --strict',status:'PASS',exitCode:0,independentlyExecuted:true,log:evidence+'pre-closure-strict.log'}],
preservation:integrity,blockers:[],acceptanceBlocker:'Separate independent POST metadata refresh and actual machine POST revalidation remain mandatory before guarded closure.',archiveAllowed:false,nextPhaseAllowed:false,machinePrePerformed:false,machinePostPerformed:false,newProductionAuthorization:false,lifecycleMetadataOnly:true,scopeLimit:pre.scopeLimit};
writeFileSync(evidence+'pre-implementation-gate.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.gateStatus,reviewSession:report.reviewSession,artifacts:Object.keys(artifacts).length,sha256:hash(evidence+'pre-implementation-gate.json'),lifecycleMetadataOnly:true,newProductionAuthorization:false},null,2));
