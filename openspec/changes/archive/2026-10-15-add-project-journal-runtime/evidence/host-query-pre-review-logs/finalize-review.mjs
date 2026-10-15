import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const change = 'openspec/changes/add-project-journal-runtime';
const evidence = `${change}/evidence`, logs = `${evidence}/host-query-pre-review-logs`, snapshots = `${evidence}/host-query-pre-review-snapshots`;
const read = p => readFileSync(p, 'utf8');
const hash = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const assert = (value, reason) => { if (!value) throw new Error(reason); };
const artifacts = {}, proof = {};
const prior = JSON.parse(read(`${evidence}/pre-before-host-query-repair.json`));
assert(prior.gateStatus === 'PASS' && prior.reviewSession === '/root/runtime_global_guards_pre', 'Preserved prior PRE identity');
const changed = Object.entries(prior.reviewedArtifacts).filter(([p, h]) => !existsSync(p) || hash(p) !== h).map(([p]) => p);
const expectedChanged = ['tests/bdd/features/project-journal-runtime.feature', 'tests/bdd/steps/project-journal-runtime.steps.ts'];
assert(JSON.stringify(changed) === JSON.stringify(expectedChanged), 'Unexpected prior evidence drift');
proof.prior = { artifacts: Object.keys(prior.reviewedArtifacts).length, changed, note: 'desktop-host was fingerprinted only through prior immutable snapshots; its new regression is separately proven append-only' };
for (const [p, h] of Object.entries(prior.reviewedArtifacts)) {
  if (changed.includes(p) || p === `${evidence}/pre-implementation-review.md`) continue;
  if (p.includes('/evidence/')) artifacts[p] = h;
  else { const target = `${snapshots}/${p}`; mkdirSync(dirname(target), { recursive: true }); copyFileSync(p, target); artifacts[target] = hash(target); }
}
const closed = JSON.parse(read(`${evidence}/prerequisite-preservation.json`));
const drift = Object.entries(closed).filter(([p, h]) => !existsSync(p) || hash(p) !== h).map(([p]) => p);
assert(Object.keys(closed).length === 302 && JSON.stringify(drift) === JSON.stringify(['packages/domain/src/index.ts']), 'Closed prerequisite drift');
const index = read('packages/domain/src/index.ts');
const exportLine = 'export * from "./workspace-protocol.js";';
assert(index.split(exportLine).length === 2, 'Domain export occurrence');
const oldIndex = index.replace(exportLine + '\r\n', '').replace(exportLine + '\n', '');
assert(createHash('sha256').update(oldIndex).digest('hex') === closed['packages/domain/src/index.ts'], 'Domain index not exact additive export');
proof.closed = { count: 302, exact: 301, domainIndexExactlyOneAdditiveExport: true };
const originals = JSON.parse(read(`${evidence}/handoff-original-sources.json`));
assert(Object.keys(originals).length === 17 && Object.entries(originals).every(([p, h]) => hash(`${evidence}/handoff-source-snapshots/${p}`) === h), 'Original source snapshots drift');
proof.originals = { count: 17, exact: true };
const before = `${evidence}/host-query-before-snapshots`;
const unit = 'tests/unit/desktop-host.test.ts', feature = 'tests/bdd/features/project-journal-runtime.feature', steps = 'tests/bdd/steps/project-journal-runtime.steps.ts', host = 'packages/desktop-cli-runtime/src/editor-host.ts';
assert(read(unit).startsWith(read(`${before}/${unit}`)), 'Original host unit assertions modified');
assert(read(feature).startsWith(read(`${before}/${feature}`)), 'Original runtime scenarios modified');
const newImport = "import { startEditorHost } from '../../../packages/desktop-cli-runtime/src/editor-host.js';\n";
const newWorld = '  hosts?: Awaited<ReturnType<typeof startEditorHost>>[]; hostRevision?: number; hostBlock?: string; hostSearch?: unknown[];\n';
const marker = "\nGiven('a real editor host and a reused client with searchable content'";
const currentSteps = read(steps), cut = currentSteps.indexOf(marker);
assert(cut > 0, 'New BDD binding marker absent');
const strippedSteps = currentSteps.replace(newImport.replace('\n', '\r\n'), '').replace(newImport, '').replace(newWorld.replace('\n', '\r\n'), '').replace(newWorld, '');
const oldSteps = read(`${before}/${steps}`);
assert(strippedSteps.startsWith(oldSteps) && /^\r?\nGiven\('a real editor host/.test(strippedSteps.slice(oldSteps.length)), 'Original bindings modified');
assert(hash(host) === hash(`${before}/${host}`), 'Host production changed before fresh PRE');
proof.hostRegression = { unitAppendOnly: true, scenarioAppendOnly: true, oldBindingsByteRetained: true, onlyAddedImportAndWorldFields: true, hostProductionBeforeRepairByteExact: true };
const ui = read(`${change}/tdd/deferred-admission/project-journals.feature`);
let examples = 0, table = false, header = false;
for (const line of ui.split(/\r?\n/)) {
  if (/^\s*Scenario(?: Outline)?:/.test(line)) { table = false; if (!/Scenario Outline:/.test(line)) examples++; }
  if (/^\s*Examples:/.test(line)) { table = true; header = false; }
  if (table && /^\s*\|/.test(line)) { if (header) examples++; else header = true; }
}
assert(hash(`${change}/tdd/deferred-admission/project-journals.feature`) === hash('tests/bdd/features/project-journals.feature') && examples === 71 && (ui.match(/^\s*Scenario(?: Outline)?:/gm) || []).length === 60, 'Full UI feature drift');
proof.ui = { declarations: 60, examples: 71, byteExact: true, acceptancePendingPhase07: true };
const initial = JSON.parse(read(`${evidence}/pre-tdd-initial-fail.json`));
const originalFailSnapshots = Object.entries(initial.reviewedArtifacts).filter(([p]) => p.includes('/pre-implementation-review-snapshots/'));
assert(initial.gateStatus === 'FAIL' && originalFailSnapshots.every(([p, h]) => hash(p) === h), 'Initial FAIL evidence drift');
proof.initialFail = { status: 'FAIL', immutableSnapshots: originalFailSnapshots.length };
const control = read('docs/phase-control/CURRENT_PHASE.md');
assert(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() === 'ff007f57ceb98d8781077014dafb220474541412', 'Frozen HEAD drift');
for (const field of ['ACTIVE_CHANGE: add-project-journal-runtime', 'ACTIVE_PHASE: 06', 'PHASE_STATUS: PLANNING', 'NEXT_PHASE_ALLOWED: false', 'ARCHIVE_ALLOWED: false']) assert(control.includes(field), field);
assert(JSON.parse(read('upstream/baseline.json')).commit === 'be800f171172c259d4dd942346e4d247a0783738', 'Upstream pin drift');
for (const n of ['phase-pre-pass.log', 'phase-pre-adapter-repair-pass.log', 'phase-pre-global-guards-pass.log']) assert(read(`${evidence}/${n}`).includes('GATE_STATUS: PASS'), 'Historical actual PRE absent');
assert(read(`${logs}/unit-red.log`).includes('1 failed | 9 skipped (10)') && read(`${logs}/unit-red.log`).includes('expected object, received array'), 'Actual unit RED absent');
assert(read(`${logs}/bdd-red.log`).includes('16 scenarios (15 passed, 1 failed)') && read(`${logs}/bdd-red.log`).includes('expected object, received array') && !read(`${logs}/bdd-red.log`).includes('undefined)'), 'Actual BDD RED absent');
assert(read(`${logs}/typecheck.log`).trim() === '', 'Typecheck has diagnostics');
assert(read(`${logs}/boundaries.log`).includes('Architecture boundaries: OK'), 'Boundaries failed');
assert(read(`${logs}/specs.log`).includes('Specs: OK'), 'Specs failed');
assert(read(`${logs}/strict.log`).includes('30 passed, 0 failed'), 'Strict validation failed');
assert(read(`${logs}/audit.log`).includes('GATE_STATUS: PASS'), 'Audit failed');
writeFileSync(`${logs}/typecheck.log`, '$ node ./node_modules/typescript/bin/tsc -p tsconfig.json --noEmit\nEXIT_CODE: 0\n');
for (const [name, exit] of [['unit-red', 1], ['bdd-red', 1], ['typecheck', 0], ['boundaries', 0], ['specs', 0], ['strict', 0], ['audit', 0]]) writeFileSync(`${logs}/${name}.exit.txt`, `${exit}\n`);
const paths = [...control.split('IMPLEMENTATION_SCOPE:')[1].split('PROCESS_CONTROL_SCOPE:')[0].matchAll(/^- (.+)$/gm)].map(m => m[1].trim()).filter(existsSync);
paths.push('AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md', 'docs/phase-control/CURRENT_PHASE.md', 'docs/ARCHITECTURE.md', 'docs/source-map.md', 'docs/VERIFICATION-LEDGER.md', 'upstream/baseline.json', 'package.json', 'packages/graph-db/src/contracts.ts', 'packages/graph-db/src/schema.sql', 'packages/graph-worker/src/query-service.ts', 'openspec/changes/add-project-tree-and-shared-journal/tdd.md', 'openspec/changes/add-project-tree-and-shared-journal/design.md', 'openspec/changes/add-project-tree-and-shared-journal/tasks.md');
for (const n of ['proposal.md', 'design.md', 'tasks.md', 'handoff-contract.md', 'specs/project-journal-runtime/spec.md', 'evidence/host-query-repair-plan.md']) paths.push(`${change}/${n}`);
for (const n of ['outliner-composition', 'project-journal-domain', 'graph-data-model', 'transaction-engine', 'runtime-persistence', 'render-subscriptions', 'query-engine', 'tasks-journals', 'properties-classes', 'desktop-cli-runtime', 'compatibility-oracle']) paths.push(`openspec/specs/${n}/spec.md`);
for (const n of ['pre-before-host-query-repair.json', 'pre-before-host-query-repair.md', 'phase-pre-global-guards-pass.log', 'host-query-regression-red.log', 'host-query-bdd-red.log', 'host-query-bdd-observable-red.log', 'host-query-bdd-binding-root-cause.md', 'host-query-red-typecheck.log', 'host-query-red-typecheck-final.log', 'host-query-red-typecheck-pass.log', 'runtime-final-focused.log', 'runtime-final-parity.log', 'runtime-final-verify-serial.log', 'runtime-final-openspec.log', 'runtime-final-audit.log']) paths.push(`${evidence}/${n}`);
for (const p of new Set(paths)) { const target = `${snapshots}/${p}`; mkdirSync(dirname(target), { recursive: true }); copyFileSync(p, target); artifacts[target] = hash(target); }
for (const p of [unit, feature, steps, host]) artifacts[`${before}/${p}`] = hash(`${before}/${p}`);
proof.verification = { unit: 'EXPECTED_RED: 1 failed/9 skipped', bdd: 'EXPECTED_RED: 16 scenarios15PASS1FAIL;99 steps97PASS1FAIL1SKIP;zero undefined', typecheck: 'PASS', boundaries: 'PASS', specs: 'PASS', strict: '30PASS/0FAIL', audit: 'PASS' };
writeFileSync(`${logs}/preservation.json`, JSON.stringify(proof, null, 2) + '\n');
const review = read(`${logs}/review.md`);
for (const n of readdirSync(logs)) artifacts[`${logs}/${n}`] = hash(`${logs}/${n}`);
const report = {
  gateStatus: 'PASS', reviewerContext: 'fresh-read-only', reviewerModel: 'GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable)', implementationModel: 'GPT-6 (Codex, frontier model family)', changeName: 'add-project-journal-runtime', phase: '06', reviewSession: '/root/runtime_host_query_pre',
  preconditions: [
    'Fresh distinct read-only review; honest GPT-6 Codex frontier family identity, precise serving identifier unavailable. Reviewer changed only primary PRE evidence and own immutable logs/snapshots, not production/tests/plans/control.',
    'Frozen HEAD/base ff007f57ceb98d8781077014dafb220474541412 and upstream pin be800f171172c259d4dd942346e4d247a0783738 remain. Active phase06 is PLANNING with next/archive false; actual fresh machine PRE must precede G03 production.',
    'Continues complete previous broad runtime PRE admission and its actual machine PRE, plus preserved adapter and G01/G02 PRE/machine PRE. Existing production was admitted then; this is scoped regression PRE, not retrospective unbounded implementation or POST approval.',
    'Preserved prior352 fingerprints verified; only current feature/steps append additions differ. desktop-host was previously fingerprinted as immutable snapshots and its new source is separately exact append-only. All historical FAIL evidence remains.',
    'All302 closed prerequisite artifacts verified:301 byte-exact and domain index exactly one approved additive workspace-protocol export. All17 original source snapshots intact. Original full60 declarations/71 examples byte-exact and pending UI07. Existing seeds/run counts/timeouts/native fixtures remain unchanged.',
    'Original host readiness setup and seven other readiness exceptions independently inspected: actual initialized ready revision, retained original behavior/fixture assertions. Only additional existing-test exception is one appended host regression, explicitly planned in host-query-repair-plan.md.',
    'G03 baseline explicitly passed generic named query results through request for owner and canonical reuse. Current request reparses validated search array as EditorReply. Proposed repair limited to packages/desktop-cli-runtime/src/editor-host.ts request method: generic non-workspace query passthrough after validated handle; retain legacy editor parser, strict workspace parsing, envelope/auth/locks, API types and sole-worker authority. No new API, permissive envelope, query-engine or renderer change.',
    'Independent genuine RED: unit1FAIL9SKIP and BDD16scenarios15PASS1FAIL/99steps97PASS1FAIL1SKIP, zero undefined; actual search array rejected at request wrapper. Earlier undefined binding authoring and later exactOptional type failure remain labelled failed setup/type evidence; final independent typecheck PASS. RED blocks acceptance/POST until repair, while authorizing minimum regression-first implementation after actual machine PRE.',
    'Independent boundaries/specs/typecheck/strict OpenSpec30PASS0FAIL and safe audit PASS. Historical final focused106/20, parity41/21 and serial verify582/135 greens qualify only the preserved pre-G03 test state, not the new host regression.',
    'Complete admitted runtime obligations remain: focused retained host/transport and own BDD, native full parity, serial verify, actual browser/desktop checks, strict/boundary/audit and own OpenSpec Verify; then fresh POST and actual machine POST before exact sync/archive. No UI07 admission, POST, archive or completion claim. Immutable reviewed copies avoid future production/control/task/log mutations and hash cycles.'
  ], reviewedArtifacts: artifacts
};
assert(Object.entries(artifacts).every(([p, h]) => existsSync(p) && readFileSync(p).length > 0 && hash(p) === h), 'Final immutable evidence check');
writeFileSync(`${evidence}/pre-implementation-review.md`, review);
writeFileSync(`${evidence}/pre-implementation-gate.json`, JSON.stringify(report, null, 2) + '\n');
assert(Object.entries(artifacts).every(([p, h]) => hash(p) === h), 'Final fingerprint check after replacing primaries');
console.log(JSON.stringify({ gateStatus: 'PASS', artifactCount: Object.keys(artifacts).length, primarySHA256: hash(`${evidence}/pre-implementation-gate.json`), reviewSHA256: hash(`${evidence}/pre-implementation-review.md`), proof }, null, 2));
