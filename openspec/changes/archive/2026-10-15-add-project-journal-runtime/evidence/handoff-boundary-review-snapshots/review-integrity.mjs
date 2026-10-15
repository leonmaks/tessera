import { readFileSync, existsSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';

const evidence = 'openspec/changes/add-project-journal-runtime/evidence';
const snapshots = `${evidence}/handoff-boundary-review-snapshots`;
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const checks = [];
function validate(label, entries) {
  const failures = entries.filter(([path, expected]) => !existsSync(path) || hash(path) !== expected).map(([path, expected]) => ({path, expected, actual: existsSync(path) ? hash(path) : null}));
  checks.push({label, entries: entries.length, status: failures.length ? 'FAIL' : 'PASS', failures});
}
const prerequisites = JSON.parse(readFileSync(`${evidence}/prerequisite-preservation.json`, 'utf8'));
const originals = JSON.parse(readFileSync(`${evidence}/handoff-original-sources.json`, 'utf8'));
const deferredPath = 'openspec/changes/add-project-journal-runtime/tdd/deferred-admission/preserved-sources.json';
const deferred = JSON.parse(readFileSync(deferredPath, 'utf8'));
validate('closed prerequisites', Object.entries(prerequisites));
validate('original source files', Object.entries(originals));
validate('original source snapshots', Object.entries(originals).map(([path, expected]) => [`${evidence}/handoff-source-snapshots/${path}`, expected]));
validate('deferred sources', Object.values(deferred).map(value => [value.destination, value.sha256]));
const oldReports = ['handoff-review.json','handoff-initial-fail.json','handoff-repair-review.json'];
const immutableReportHashes = {};
for (const name of oldReports) {
  const path = `${evidence}/${name}`;
  const report = JSON.parse(readFileSync(path, 'utf8'));
  immutableReportHashes[path] = hash(path);
  validate(`prior ${name} artifacts`, Object.entries(report.reviewedArtifacts));
  if (report.gateStatus !== 'FAIL') throw new Error('Historical handoff FAIL was changed');
}
const featurePath = 'openspec/changes/add-project-tree-and-shared-journal/bdd/project-journals.feature';
const feature = readFileSync(featurePath, 'utf8');
const declarations = [...feature.matchAll(/^\s+Scenario(?: Outline)?:/gm)].length;
const ordinary = [...feature.matchAll(/^\s+Scenario:/gm)].length;
let table = false, header = false, rows = 0;
for (const line of feature.split(/\r?\n/)) {
  if (/^\s*Examples:/.test(line)) { table = true; header = true; continue; }
  if (table && /^\s*\|/.test(line)) { if (header) header = false; else rows++; }
  else if (table && line.trim() && !/^\s*#/.test(line)) table = false;
}
const examples = ordinary + rows;
const normativePath = 'openspec/changes/add-project-tree-and-shared-journal/specs/project-journals/spec.md';
const normative = readFileSync(normativePath, 'utf8');
const ids = [...normative.matchAll(/^#### Scenario: (PJ\d+)/gm)].map(match => match[1]);
if (declarations !== 60 || examples !== 71 || new Set(ids).size !== 60) throw new Error('Original PJ declarations/examples lost');
validate('original full feature matches deferred', [[featurePath, hash(deferred['tests/bdd/features/project-journals.feature'].destination)]]);
const priorSnapshot = `${evidence}/handoff-repair-review-snapshots/${normativePath}`;
validate('normative full spec unchanged since prior FAIL', [[normativePath, hash(priorSnapshot)]]);
for (const name of ['outliner-composition','project-journal-domain']) {
  const carrier = name === 'outliner-composition' ? 'composition' : 'domain';
  const archived = readFileSync(`openspec/changes/archive/2026-10-14-add-project-journal-${carrier}/specs/${name}/spec.md`,'utf8');
  const main = readFileSync(`openspec/specs/${name}/spec.md`,'utf8');
  const requirements = text => text.slice(text.indexOf('### Requirement:')).replaceAll('\r\n','\n').trim();
  const same = requirements(archived) === requirements(main);
  checks.push({label:`exact archived ${carrier} requirements synced to main`,entries:1,status:same?'PASS':'FAIL',failures:same?[]:['requirements differ']});
}
const control = readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');
const head = execFileSync('git', ['rev-parse','HEAD'], {encoding:'utf8'}).trim();
const pin = JSON.parse(readFileSync('upstream/baseline.json','utf8')).commit;
if (head !== 'ff007f57ceb98d8781077014dafb220474541412' || pin !== 'be800f171172c259d4dd942346e4d247a0783738') throw new Error('Frozen baseline changed');
for (const field of ['ACTIVE_CHANGE: add-project-journal-runtime','ACTIVE_PHASE: 06','PHASE_STATUS: HANDOFF_REQUIRED','NEXT_PHASE_ALLOWED: false','ARCHIVE_ALLOWED: false']) if (!control.includes(field)) throw new Error(`Control changed: ${field}`);
const changed = execFileSync('git',['diff','--name-only',head],{encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
const allowedChanged = ['docs/VERIFICATION-LEDGER.md','docs/phase-control/CURRENT_PHASE.md','docs/source-map.md','packages/domain/src/index.ts','packages/outliner/src/index.ts'];
if (changed.some(path => !allowedChanged.includes(path))) throw new Error('Unexpected tracked source change');
const absentRuntime = ['packages/domain/src/workspace-protocol.ts','packages/graph-db/src/sqlite-graph-core.ts','packages/graph-db/src/browser-graph.ts','packages/graph-worker/src/portable-editor-runtime.ts','packages/graph-worker/src/browser-editor-runtime.ts','packages/graph-worker/src/project-journal-runtime.ts','packages/graph-worker/src/workspace-queries.ts','packages/graph-worker/src/workspace-order.ts','packages/graph-client/src/workspace-context.ts','apps/web/src/capture-intents.ts','tests/unit/workspace-identity-runtime.test.ts','tests/unit/project-journal-runtime.test.ts','tests/unit/project-journal-atomicity.test.ts','tests/unit/project-journal-query.test.ts','tests/unit/workspace-protocol.test.ts','tests/unit/workspace-client-context.test.ts','tests/unit/capture-intent-codec.test.ts','tests/unit/browser-graph-adapter.test.ts','tests/property/workspace-journal-invariants.test.ts','tests/property/capture-intent-invariants.test.ts','tests/parity/project-journal-runtime.test.ts','tests/bdd/features/project-journal-runtime.feature','tests/bdd/features/project-journals.feature','tests/bdd/steps/project-journal-runtime.steps.ts','tests/bdd/steps/project-journals.steps.ts','tests/support/project-journal-runtime.ts','tests/e2e/project-journal-worker.spec.ts'];
if (absentRuntime.some(existsSync)) throw new Error('Runtime production/test implementation preceded handoff');
const paths = [
 'AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md','docs/phase-control/CURRENT_PHASE.md','docs/ARCHITECTURE.md','upstream/baseline.json',
 ...['proposal.md','design.md','tasks.md','handoff-contract.md','specs/project-journal-runtime/spec.md','evidence/handoff-scope-root-cause.md'].map(path => `openspec/changes/add-project-journal-runtime/${path}`),
 ...['proposal.md','design.md','tasks.md','tdd.md','specs/project-journals/spec.md','bdd/project-journals.feature'].map(path => `openspec/changes/add-project-tree-and-shared-journal/${path}`),
 ...['graph-data-model','transaction-engine','outliner-composition','project-journal-domain','runtime-persistence','render-subscriptions','query-engine','tasks-journals','properties-classes','desktop-cli-runtime','compatibility-oracle'].map(name => `openspec/specs/${name}/spec.md`),
 `${evidence}/prerequisite-preservation.json`,`${evidence}/handoff-original-sources.json`,deferredPath,...Object.values(deferred).map(value => value.destination),...Object.keys(originals),
 'packages/domain/src/project-journals.ts','packages/outliner/src/index.ts','packages/graph-db/src/browser-opfs.ts','packages/graph-worker/src/query-service.ts','packages/graph-worker/package.json','packages/graph-client/src/editor-client.ts','scripts/boundary-rules.mjs','docs/VERIFICATION-LEDGER.md',
 ...oldReports.map(name => `${evidence}/${name}`),`${evidence}/handoff-initial-fail-review.md`,`${evidence}/handoff-repair-review.md`,
 ...['composition','domain'].flatMap(name => [`openspec/changes/archive/2026-10-14-add-project-journal-${name}/evidence/post-implementation-gate.json`,`openspec/changes/archive/2026-10-14-add-project-journal-${name}/evidence/archive-audit.log`]),
 'openspec/changes/archive/2026-10-14-add-project-journal-composition/evidence/phase-post-pass.log','openspec/changes/archive/2026-10-14-add-project-journal-composition/evidence/sync-and-closure.md','openspec/changes/archive/2026-10-14-add-project-journal-domain/evidence/phase-post-closure-pass.log','openspec/changes/archive/2026-10-14-add-project-journal-domain/evidence/post-closure-simultaneous-integrity.json',
];
const reviewedArtifacts = {};
for (const path of new Set(paths)) {
 const destination = `${snapshots}/${path}`;
 mkdirSync(dirname(destination), {recursive:true}); copyFileSync(path,destination);
 reviewedArtifacts[destination] = hash(destination);
}
const result = {status: checks.some(check=>check.status==='FAIL')?'FAIL':'PASS',checkedAt:new Date().toISOString(),checks,feature:{declarations,examples,normativeIds:new Set(ids).size},head,pin,controlStatus:'HANDOFF_REQUIRED',immutableReportHashes,changedTrackedFiles:changed,absentRuntimeFiles:absentRuntime.length,reviewedArtifacts};
writeFileSync(`${snapshots}/integrity-results.json`,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,reviewedArtifacts:Object.keys(reviewedArtifacts).length},null,2));
if (result.status==='FAIL') process.exitCode=1;
