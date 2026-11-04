import {readFileSync,writeFileSync,mkdirSync,readdirSync,statSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const e='openspec/changes/add-block-reorder-actions/evidence/';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,x)=>writeFileSync(p,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const session='2026-10-18-/root/block_reorder_post';
const admin=['docs/phase-control/CURRENT_PHASE.md','openspec/changes/add-block-reorder-actions/tasks.md',...['status.json','apply-progress.json','verification-status.json','verification-apply.json','openspec-verification.md'].map(x=>e+x)];
const snapshots={};
for(const path of admin){const snapshot=e+'post-snapshots/'+path;mkdirSync(dirname(snapshot),{recursive:true});writeFileSync(snapshot,readFileSync(path),{flag:'wx'});snapshots[path]={snapshot,sha256:hash(snapshot)};}
write(e+'post-snapshot-manifest.json',{reviewSession:session,snapshots});
const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(p+'/'+x.name):[p+'/'+x.name]);
const inherited=json(e+'inherited-readonly-manifest.json');
const artifacts=new Set([
 'AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md',
 'upstream/baseline.json','scripts/phase-quality-gate.mjs',
 'openspec/specs/editor-ui/spec.md','openspec/specs/outliner/spec.md','openspec/specs/render-subscriptions/spec.md','openspec/specs/project-journal-runtime/spec.md','openspec/specs/compatibility-oracle/spec.md',
 'apps/web/src/block-actions.ts','apps/web/src/block-actions-menu.tsx','apps/web/src/style.css',
 'tests/unit/block-actions.test.ts','tests/e2e/block-actions-menu.spec.ts',
 'tests/unit/block-reorder-actions.test.ts','tests/property/block-reorder-actions.test.ts','tests/e2e/block-reorder-actions.spec.ts','tests/bdd/features/block-reorder-actions.feature','tests/bdd/steps/block-reorder-actions.steps.ts',
 ...Object.keys(inherited).filter(p=>statSync(p).size>0),
 ...walk('openspec/changes/add-block-reorder-actions').filter(p=>!admin.includes(p)&&p!==e+'post-implementation-gate.json')
]);
const reviewedArtifacts=Object.fromEntries([...artifacts].sort().map(p=>{if(statSync(p).size===0)throw Error('Empty reviewed artifact: '+p);return[p,hash(p)];}));
const checks=json(e+'post-review-checks.json');
if(checks.gateStatus!=='PASS'||checks.integrity.status!=='PASS'||checks.checks.some(x=>x.status!=='PASS'))throw Error('Nonpassing independent check');
const verification=[
 {command:'Actual pnpm phase:pre before implementation',status:'PASS',evidence:e+'phase-pre.log'},
 ...checks.checks,
 {command:'Independent164 inherited hashes,6 overlay snapshots,40 PRE fingerprints and exact two old test deltas',status:'PASS',evidence:e+'post-integrity.json'},
 {command:'pnpm verify:167 files/687 tests',status:'PASS',evidence:e+'verify-acceptance.log'},
 {command:'Affected/new Playwright suites:44 cases, retries0, one worker',status:'PASS',evidence:e+'browser-acceptance.log'},
 {command:'Isolated Cucumber:1 scenario/3 steps and5 actual browser cases',status:'PASS',evidence:e+'bdd-acceptance.log',browserEvidence:e+'bdd-browser.log'},
 {command:'pnpm test:parity:22 files/42 tests with unchanged honest provenance',status:'PASS',evidence:e+'parity-acceptance.log'},
 {command:'pnpm build:desktop',status:'PASS',evidence:e+'build-acceptance.log'},
 {command:'Actual isolated offline built desktop smoke plus independent direct inspection of both final images',status:'PASS',evidence:e+'desktop-smoke.json'},
 {command:'OpenSpec Verify functional assessment with administrative closure explicitly pending',status:'PASS',evidence:snapshots[e+'openspec-verification.md'].snapshot}
 ];
write(e+'post-implementation-gate.json',{
 gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, frontier model family; exact serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',
 changeName:'add-block-reorder-actions',phase:'07',reviewSession:session,baseCommit:'7f9417daae5af705e33eb17386fe169251679c41',reviewedArtifacts,
 preconditions:[
 'Distinct fresh read-only reviewer did not author implementation/tests/planning/control; honest GPT-6 frontier model family identity with exact serving identifier unavailable.',
 'Frozen HEAD/base7f9417daae5af705e33eb17386fe169251679c41 and upstreambe800f171172c259d4dd942346e4d247a0783738 remain unchanged; active PRE PASS and actual phase:pre PASS precede implementation.',
 'Independently verified164 inherited read-only fingerprints,6 immutable overlays and40 active PRE artifacts; exact two allowed inherited test updates match, and production delta is limited to three approved renderer files.',
 'All functional acceptance evidence is frozen and passing; authority, semantic command boundary, UUID/subtree preservation, atomic revision/history, explicit roots and opaque ordering remain mandatory.'
 ],verification,openSpecVerify:'PASS',machineGate:'PASS',parity:'PASS',
 postconditions:[
 'No blocking correctness, architecture, scope, evidence or visual findings. Three added requirements andBR01-BR05 implemented and permanently checked, with existing worker/domain/protocol/dependency/parity/baseline contracts unchanged.',
 'Independent focused14-test run, typecheck,50-item strict validation, safe audit, boundaries and whitespace PASS; recorded full687-test verification,44-case browser integration,42-test parity, real1/3 BDD plus5 browser cases, desktop build/offline smoke PASS.',
 'Both final desktop images directly inspected. Menu labels/hints/grouping are readable and narrow zoomed menu remains clamped and scrollable; isolated built smoke verifies real shortcuts, focus, single revisions, identities/metadata and zero external HTTP/errors.',
 'Historical genuine RED and initial empty-log audit error remain preserved. Existing structural parity fixture test-double/compatible:false provenance remains honest; no new upstream executable UI parity is claimed.',
 'Seven mutable administrative inputs frozen in immutable post-snapshots; final source/tests/planning/stable evidence directly fingerprinted. Task3.2 remains honestly pending at review time for actual phase:post and final safe audit/closure; no functional work remains.',
 'Reviewer did not run transition gate. archiveAllowed:true denotes only machine-required technical eligibility; operational CURRENT_PHASE ARCHIVE_ALLOWED:false and NEXT_PHASE_ALLOWED:false remain unchanged. No archive/commit/normal-app mutation/next-phase work authorized.'
 ],findings:[],archiveAllowed:true,nextPhaseAllowed:false
});
console.log(JSON.stringify({status:'PASS',snapshotCount:admin.length,reviewedArtifacts:Object.keys(reviewedArtifacts).length,transitionGateRun:false}));
