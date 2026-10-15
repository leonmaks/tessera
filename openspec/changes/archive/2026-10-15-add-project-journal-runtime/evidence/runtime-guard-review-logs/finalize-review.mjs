import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const root = 'openspec/changes/add-project-journal-runtime';
const evidence = `${root}/evidence`;
const logs = `${evidence}/runtime-guard-review-logs`;
const snapshots = `${evidence}/runtime-guard-review-snapshots`;
const read = p => readFileSync(p, 'utf8');
const hash = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const requireTrue = (v, m) => { if (!v) throw new Error(m); };
const artifacts = {};
const preservation = {};
const prior = JSON.parse(read(`${evidence}/pre-before-runtime-guard-regressions.json`));
requireTrue(prior.gateStatus === 'PASS' && prior.reviewSession === '/root/runtime_adapter_fixture_pre', 'Preserved primary PRE identity/status');
const newTests = ['tests/unit/project-journal-runtime.test.ts', 'tests/unit/project-journal-query.test.ts', 'tests/bdd/features/project-journal-runtime.feature', 'tests/bdd/steps/project-journal-runtime.steps.ts'];
const mismatch = Object.entries(prior.reviewedArtifacts).filter(([p, h]) => !existsSync(p) || hash(p) !== h).map(([p]) => p);
requireTrue(JSON.stringify(mismatch) === JSON.stringify(newTests), 'Unexpected prior review fingerprint drift');
for (const [p, h] of Object.entries(prior.reviewedArtifacts)) if (!newTests.includes(p)) artifacts[p] = h;
preservation.priorReview = { count: Object.keys(prior.reviewedArtifacts).length, changed: mismatch, status: prior.gateStatus, session: prior.reviewSession };
const closed = JSON.parse(read(`${evidence}/prerequisite-preservation.json`));
const closedMismatch = Object.entries(closed).filter(([p, h]) => !existsSync(p) || hash(p) !== h).map(([p]) => p);
requireTrue(Object.keys(closed).length === 302 && JSON.stringify(closedMismatch) === JSON.stringify(['packages/domain/src/index.ts']), 'Closed prerequisites drift');
const domainIndex = read('packages/domain/src/index.ts');
const exportLine = 'export * from "./workspace-protocol.js";';
const originalIndex = domainIndex.replace(exportLine + '\r\n', '').replace(exportLine + '\n', '');
requireTrue(createHash('sha256').update(originalIndex).digest('hex') === closed['packages/domain/src/index.ts'], 'Domain index not exactly one additive export');
preservation.closed = { count: 302, exceptions: closedMismatch, allOtherHashesMatch: true, indexExactlyOneAdditiveExport: true };
const originals = JSON.parse(read(`${evidence}/handoff-original-sources.json`));
requireTrue(Object.entries(originals).every(([p, h]) => hash(`${evidence}/handoff-source-snapshots/${p}`) === h), 'Original source snapshots drift');
preservation.originalSources = { count: Object.keys(originals).length, allSnapshotsMatch: true };
const guardSources = new Map([
 ['tests/unit/project-journal-runtime.test.ts', 'project-journal-runtime.test.ts'],
 ['tests/unit/project-journal-query.test.ts', 'project-journal-query.test.ts'],
 ['tests/bdd/features/project-journal-runtime.feature', 'project-journal-runtime.feature'],
 ['tests/bdd/steps/project-journal-runtime.steps.ts', 'project-journal-runtime.steps.ts']
]);
for (const [p, n] of guardSources) {
 const before = read(`${evidence}/guard-before-${n}.snapshot`); const now = read(p);
 let restored;
 if (n.endsWith('test.ts')) { requireTrue(now.startsWith(before), `${p} is not append only`); restored = before; }
 else if (n.endsWith('feature')) restored = now.replace(/  Scenario: PR06 Event title inverse preserves a foreign ordinary page[\s\S]*?(?=  Scenario: PR08 Date roles limits and legacy ownership are coherent)/, '');
 else { const start = now.indexOf("Given('an event was renamed and a foreign page occupies its former title'"); const end = now.indexOf("After({ tags: '@runtime-carrier' }"); requireTrue(start >= 0 && end > start, 'BDD additions delimiters'); restored = now.slice(0, start) + now.slice(end); }
 requireTrue(restored === before, `Prior assertions or bindings changed: ${p}`);
}
preservation.guards = { allFourOriginalSourcesByteRetained: true, additionalUnitCases: 3, additionalObservableScenarios: 2, noReplacedAssertion: true };
const feature = read(`${root}/tdd/deferred-admission/project-journals.feature`);
let examples = 0, table = false, header = false;
for (const line of feature.split(/\r?\n/)) {
 if (/^\s*Scenario(?: Outline)?:/.test(line)) { table = false; if (!/Scenario Outline:/.test(line)) examples++; }
 if (/^\s*Examples:/.test(line)) { table = true; header = false; }
 if (table && /^\s*\|/.test(line)) { if (header) examples++; else header = true; }
}
requireTrue(hash(`${root}/tdd/deferred-admission/project-journals.feature`) === hash('tests/bdd/features/project-journals.feature') && examples === 71 && (feature.match(/^\s*Scenario(?: Outline)?:/gm) || []).length === 60, 'Original feature drift');
preservation.originalFeature = { byteExact: true, declarations: 60, examples: 71, fullUiAcceptancePending: true };
const initial = JSON.parse(read(`${evidence}/pre-tdd-initial-fail.json`));
const initialSnapshots = Object.entries(initial.reviewedArtifacts).filter(([p]) => p.includes('/pre-implementation-review-snapshots/'));
requireTrue(initial.gateStatus === 'FAIL' && initialSnapshots.every(([p, h]) => hash(p) === h), 'Original FAIL/snapshots altered');
preservation.initialFail = { gateStatus: initial.gateStatus, preservedSnapshots: initialSnapshots.length };
const head = execFileSync('git', ['-c', 'core.fsmonitor=false', 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const control = read('docs/phase-control/CURRENT_PHASE.md');
requireTrue(head === 'ff007f57ceb98d8781077014dafb220474541412', 'Frozen HEAD moved');
requireTrue(control.includes('PHASE_STATUS: PLANNING') && control.includes('NEXT_PHASE_ALLOWED: false') && control.includes('ARCHIVE_ALLOWED: false'), 'Control is not paused planning');
requireTrue(JSON.parse(read('upstream/baseline.json')).commit === 'be800f171172c259d4dd942346e4d247a0783738', 'Native baseline changed');
requireTrue(read(`${evidence}/phase-pre-pass.log`).includes('GATE_STATUS: PASS') && read(`${evidence}/phase-pre-adapter-repair-pass.log`).includes('GATE_STATUS: PASS'), 'Historical actual machine PRE absent');
preservation.lifecycle = { head, activeChange: 'add-project-journal-runtime', phase: '06', planning: true, nextPhaseAllowed: false, archiveAllowed: false };
for (const name of ['strict', 'boundaries', 'typecheck', 'specs']) requireTrue(read(`${logs}/${name}.exit.txt`).trim() === '0', `${name} failed`);
for (const name of ['red', 'bdd-red']) requireTrue(read(`${logs}/${name}.exit.txt`).trim() === '1', `${name} unexpected status`);
requireTrue(read(`${logs}/red.log`).includes('3 failed | 16 skipped (19)'), 'New regression RED shape');
requireTrue(read(`${logs}/bdd-red.log`).includes('15 scenarios (13 passed, 2 failed)'), 'BDD RED shape');
writeFileSync(`${logs}/preservation.json`, JSON.stringify(preservation, null, 2) + '\n');
const implSection = control.split('IMPLEMENTATION_SCOPE:')[1].split('PROCESS_CONTROL_SCOPE:')[0];
const paths = [...implSection.matchAll(/^- (.+)$/gm)].map(m => m[1].trim()).filter(p => existsSync(p));
paths.push('AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md', 'docs/phase-control/CURRENT_PHASE.md', 'docs/ARCHITECTURE.md', 'upstream/baseline.json', 'package.json', 'packages/graph-db/src/contracts.ts', 'packages/graph-db/src/schema.sql', 'packages/graph-worker/src/query-service.ts');
for (const name of ['proposal.md', 'design.md', 'tasks.md', 'handoff-contract.md', 'specs/project-journal-runtime/spec.md', 'evidence/runtime-guard-repair-plan.md']) paths.push(`${root}/${name}`);
for (const name of ['project-journal-domain', 'outliner-composition', 'query-engine', 'graph-data-model', 'transaction-engine', 'properties-classes', 'tasks-journals', 'render-subscriptions', 'runtime-persistence', 'desktop-cli-runtime', 'compatibility-oracle']) paths.push(`openspec/specs/${name}/spec.md`);
for (const p of new Set(paths)) { const target = `${snapshots}/${p}`; mkdirSync(dirname(target), { recursive: true }); copyFileSync(p, target); artifacts[target] = hash(target); }
for (const p of newTests) artifacts[p] = hash(p);
for (const name of ['pre-before-runtime-guard-regressions.json', 'pre-before-runtime-guard-regressions.md', 'phase-pre-pass.log', 'phase-pre-adapter-repair-pass.log', 'pre-tdd-initial-fail.json', 'pre-tdd-initial-fail.md', 'runtime-guard-repair-plan.md', 'runtime-guard-regressions-red.log', 'runtime-guard-bdd-red.log', 'runtime-guard-tdd-typecheck.log', 'runtime-read-performance-root-cause.md', 'runtime-focused-green.log', 'runtime-focused-native-green.log', 'runtime-verify-initial.log', 'runtime-full-parity.log', 'runtime-desktop-checks.log', 'runtime-browser-green.log', 'guard-before-project-journal-runtime.test.ts.snapshot', 'guard-before-project-journal-query.test.ts.snapshot', 'guard-before-project-journal-runtime.feature.snapshot', 'guard-before-project-journal-runtime.steps.ts.snapshot']) artifacts[`${evidence}/${name}`] = hash(`${evidence}/${name}`);
for (const name of readdirSync(logs)) artifacts[`${logs}/${name}`] = hash(`${logs}/${name}`);
artifacts[`${evidence}/pre-implementation-review.md`] = hash(`${evidence}/pre-implementation-review.md`);
const report = {
 gateStatus: 'PASS', reviewerContext: 'fresh-read-only', reviewerModel: 'GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable)', implementationModel: 'GPT-6 (Codex, frontier model family)', changeName: 'add-project-journal-runtime', phase: '06', reviewSession: '/root/runtime_global_guards_pre',
 preconditions: [
  'Fresh distinct read-only scoped repair PRE; reviewer wrote only own primary PRE report/review and immutable evidence logs/snapshots, with honest GPT-6 Codex frontier family identity and no precise serving identifier claim.',
  'Frozen base/HEAD ff007f57ceb98d8781077014dafb220474541412 and pinned upstream be800f171172c259d4dd942346e4d247a0783738 are unchanged. Active phase06 is PLANNING with next/archive false. Fresh actual machine PRE must precede proposed production guard repairs.',
  'Preserved complete prior broad PRE and actual machine PRE admission precede existing runtime production. All prior primary review fingerprints match except the four append-only new guard regression sources; all historical FAILs and machine PRE evidence remain preserved. This review continues the prior complete admission without expanding its exact production scope.',
  'All302 closed prerequisite hashes match except the explicitly admitted domain index, independently proved to differ by exactly one additive workspace-protocol export. All17 original source snapshots match. No closed domain/composition/native fixture, baseline, query-engine, gate-policy or renderer component repair is admitted.',
  'Four guard-before source comparisons prove original unit assertions and BDD scenarios/bindings byte-retained. Three permanent unit regression cases and two direct observable scenarios reproduce actual missing rejection, not setup failures. Original full60 declarations/71 examples remain byte-exact and pending UI07; prior property seeds/run counts/timeouts and native fixtures are unchanged.',
  'Independent RED: three unit failures with16 skipped, BDD15 scenarios13PASS2FAIL and zero undefined. Independent typecheck, boundaries, spec checks and strict OpenSpec30/0 PASS. Expected RED blocks acceptance/POST but supplies the regression-first prerequisite for bounded implementation after machine PRE.',
  'G01 proposed repair is limited to existing candidate event stored-title uniqueness against other live ordinary pages using exact localeCompare accent semantics, excluding journal namespace and preserving display-title duplicates and existing suffixes. Inverse conflicts must reject before commit without consuming history or altering foreign facts.',
  'G02 proposed repair is limited to validating complete live Datalog-selected typed project-node parent membership/cardinality/acyclicity before tree or project-journal publication. Reads remain passive and bounded; no autorepair/raw writes/JS replacement of public Datalog selection. Generic canonical pages remain accessible.',
  'Existing eight readiness-only diffs retain behavior assertions and use actual initialized ready revision. Portable owner caches immutable reads by actual authoritative revision/schemaVersion and rejects mid-read drift; GraphDatabase remains the sole mutable writer. Strict additive protocol/schema validation and single-owner serial queue remain required.',
  'Historical native focused40, fullverify579/135, fullparity41/21, desktop15 and browser3 greens qualify only their prior state. Sandbox/environment failure and property timeout logs remain labelled failures; no assertion/seed/timeout weakening. After guard repair rerun relevant/full exits, own OpenSpec Verify, fresh POST and actual machine POST before sync/archive. No phase07, POST or closure approval.'
 ], reviewedArtifacts: artifacts
};
writeFileSync(`${evidence}/pre-implementation-gate.json`, JSON.stringify(report, null, 2) + '\n');
requireTrue(Object.entries(report.reviewedArtifacts).every(([p, h]) => hash(p) === h), 'Final fingerprint verification');
console.log(JSON.stringify({ gateStatus: report.gateStatus, reviewedArtifacts: Object.keys(artifacts).length, reportSha256: hash(`${evidence}/pre-implementation-gate.json`), reviewSha256: hash(`${evidence}/pre-implementation-review.md`), preservation }, null, 2));
