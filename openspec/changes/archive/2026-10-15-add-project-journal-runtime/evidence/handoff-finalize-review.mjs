import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = 'openspec/changes/add-project-journal-runtime/evidence';
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const result = JSON.parse(readFileSync(`${root}/handoff-preservation-results.json`, 'utf8'));
const reviewedArtifacts = { ...result.reviewedArtifacts };
for (const name of ['handoff-preservation-results.json','handoff-preservation-check.mjs','handoff-review.md']) reviewedArtifacts[`${root}/${name}`] = hash(`${root}/${name}`);
const report = {
  gateStatus: 'FAIL', reviewKind: 'handoff-planning', reviewerContext: 'fresh-read-only',
  reviewerModel: 'GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable)',
  implementationModel: 'GPT-6 (Codex, frontier model family)', testFixModel: 'GPT-6 (Codex, frontier model family)',
  changeName: 'add-project-journal-runtime', phase: '06', reviewSession: '/root/project_runtime_handoff', reviewedAt: new Date().toISOString(),
  baselineCommit: 'ff007f57ceb98d8781077014dafb220474541412', upstreamCommit: 'be800f171172c259d4dd942346e4d247a0783738', reviewedArtifacts,
  preconditions: [
    'Fresh independent read-only planning context; evidence-only writes.',
    'Control HANDOFF_REQUIRED, exact runtime change/phase06, frozen baseline and upstream pin.',
    '302 closed predecessor fingerprints,17 source hashes/snapshots and3 deferred sources unchanged.',
    'Original60 declarations/71 expanded examples remain required; runtime production/tests absent.',
    'Explicit bounded phase01 adapter repair, atomic browser adoption and domain-index export exception disclosed.',
    'Safe audit, strict OpenSpec validation and typecheck independently PASS.',
    'Genuine runtime RED and production PRE/machine PRE are still required.'
  ],
  findings: [{ id:'H01', severity:'blocking', file:'openspec/changes/add-project-journal-runtime/tasks.md', line:25,
    description:'Runtime closure selects original @runtime/@admission full normative UI examples whose navigation/address/visible recovery observables exceed frozen phase06 scope.',
    relatedFiles:['openspec/changes/add-project-journal-runtime/handoff-contract.md:62','openspec/changes/add-project-journal-runtime/handoff-contract.md:68'],
    repair:'Keep original full PJ feature unchanged and full UI acceptance pending07; own PR01–PR12 @runtime-carrier must be the phase06 closure selection. Map runtime aspects without whole original-scenario PASS. Label optional admission API smoke partial-only. Fresh handoff review after coherent planning repair.' }],
  commands:[
    { command:'pnpm check:phase-gate', exitCode:0, status:'PASS', implementationLocked:true, log:`${root}/handoff-audit.log` },
    { command:'pnpm exec openspec validate --all --strict', exitCode:0, status:'PASS', passed:30, failed:0, log:`${root}/handoff-strict.log` },
    { command:'pnpm typecheck', exitCode:0, status:'PASS', log:`${root}/handoff-typecheck.log` },
    { command:`node ${root}/handoff-preservation-check.mjs`, exitCode:0, status:'PASS', result:`${root}/handoff-preservation-results.json` }
  ],
  planningAllowed:true, testPreparationAllowed:false, productionImplementationAllowed:false, preImplementationGate:'NOT_PERFORMED', machinePREPerformed:false,
  archiveAllowed:false, nextPhaseAllowed:false, uiImplementationAllowed:false,
  postconditions:['No production/tests/control/plans were edited; evidence and immutable review snapshots only.', 'Blocking BDD ownership contradiction must be repaired with fresh planning review.', 'No primary PRE, machine PRE/POST, sync, archive or next-phase transition performed.']
};
for (const [path, expected] of Object.entries(reviewedArtifacts)) if (hash(path) !== expected) throw new Error(`Stale review artifact: ${path}`);
writeFileSync(`${root}/handoff-review.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ gateStatus:report.gateStatus, reviewKind:report.reviewKind, fingerprints:Object.keys(reviewedArtifacts).length, findings:report.findings.map(f => f.id), productionImplementationAllowed:false }));
