import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const evidence = 'openspec/changes/add-project-journal-runtime/evidence';
const snapshots = `${evidence}/handoff-boundary-review-snapshots`;
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const integrity = JSON.parse(readFileSync(`${snapshots}/integrity-results.json`, 'utf8'));
if (integrity.status !== 'PASS') throw new Error('Integrity is not PASS');
const reviewedArtifacts = {...integrity.reviewedArtifacts};
for (const path of [`${snapshots}/review-integrity.mjs`,`${snapshots}/integrity-results.json`,`${snapshots}/finalize-review.mjs`,`${evidence}/handoff-boundary-review.md`]) reviewedArtifacts[path] = hash(path);
const report = {
 gateStatus:'PASS', reviewKind:'handoff-planning-boundary-repair', reviewerContext:'fresh-read-only',
 reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable)',
 implementationModel:'GPT-6 (Codex, frontier model family)', testFixModel:'GPT-6 (Codex, frontier model family)',
 changeName:'add-project-journal-runtime', phase:'06', reviewSession:'/root/project_runtime_boundary_handoff', reviewedAt:new Date().toISOString(),
 baselineCommit:integrity.head, upstreamCommit:integrity.pin, reviewedArtifacts,
 preconditions:[
  'Fresh independent read-only HANDOFF review; evidence-only writes, never implementer self-approval.',
  'Control remains phase06 HANDOFF_REQUIRED with exact active runtime change, frozen baseline/pin and honest frontier model metadata.',
  'Archived composition/domain CLOSED with actual machine POST, exact spec sync and immutable source/review evidence.',
  '302 prerequisite/17 original-source/17 source-snapshot/3 deferred-source hashes verified unchanged.',
  'Initial50-artifact H01 FAIL and second65-artifact H02/H03 FAIL histories retained and verified.',
  'Live runtime and umbrella tasks/TDD/design/spec reviewed coherently; original60/71 full UI acceptance preserved.',
  'Exact browser graph-worker owner factory, transport-only app boundary and callback-scoped SQLite repair disclosed.',
  'No runtime production or executable runtime test implementation yet; genuine RED and separate fresh PRE/machine PRE required.',
  'Safe audit, strict OpenSpec30/0 and typecheck independently PASS.'
 ],
 findings:[], resolvedFindings:[
  {id:'H01',status:'RESOLVED',basis:'Runtime closure selects own PR01–PR12 @runtime-carrier; original fullPJ UI outcomes remain pending07.'},
  {id:'H02',status:'RESOLVED',basis:'Live umbrella delegated task4.5 and TDD agree with active closure; full original spec/feature/tag obligations retained.'},
  {id:'H03',status:'RESOLVED',basis:'Exact public graph-worker browser-editor-runtime factory owns OPFS/adoption/core; app transport-only without graph-db/SQL. Checker exception grants no waiver.'}
 ],
 commands:[
  {command:'pnpm check:phase-gate',exitCode:0,status:'PASS',output:'IMPLEMENTATION_LOCKED: true; GATE_STATUS: PASS',transition:false},
  {command:'pnpm exec openspec validate --all --strict',exitCode:0,status:'PASS',passed:30,failed:0,informationalNoticesRetained:true},
  {command:'pnpm typecheck',exitCode:0,status:'PASS',output:'tsc -p tsconfig.json --noEmit'},
  {command:`node ${snapshots}/review-integrity.mjs`,exitCode:0,status:'PASS',result:`${snapshots}/integrity-results.json`}
 ],
 preservation:integrity, planningAllowed:true,testPreparationAllowed:true,productionImplementationAllowed:false,
 preImplementationGate:'NOT_PERFORMED',machinePREPerformed:false,machinePOSTPerformed:false,
 archiveAllowed:false,nextPhaseAllowed:false,uiImplementationAllowed:false,
 qualification:'Planning/test-preparation only; no new runtime acceptance/native parity or predecessor rerun is claimed.',
 postconditions:[
  'No production/tests/plans/control/baselines/gates/predecessor evidence changed; separate review evidence only.',
  'H01/H02/H03 planning ownership and authority repairs coherently resolved without weakening original outcomes.',
  'Control stays HANDOFF_REQUIRED; genuine failing tests and a separate fresh PRE plus machine PRE precede production.',
  'Full PR01–PR12 focused/BDD/parity/serial verify/browser/desktop/OpenSpec Verify/POST/machine POST/guarded sync/archive still required.',
  'Original full60 declarations/71 examples remain pending phase07 acceptance and no next phase is authorized.'
 ]
};
for (const [path,expected] of Object.entries(reviewedArtifacts)) if (hash(path)!==expected) throw new Error(`Stale artifact ${path}`);
for (const [path,expected] of Object.entries(integrity.immutableReportHashes)) if (hash(path)!==expected) throw new Error(`Historical FAIL changed ${path}`);
writeFileSync(`${evidence}/handoff-boundary-review.json`,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({gateStatus:report.gateStatus,reviewKind:report.reviewKind,fingerprints:Object.keys(reviewedArtifacts).length,planningAllowed:true,testPreparationAllowed:true,productionImplementationAllowed:false,machinePREPerformed:false,nextPhaseAllowed:false}));
