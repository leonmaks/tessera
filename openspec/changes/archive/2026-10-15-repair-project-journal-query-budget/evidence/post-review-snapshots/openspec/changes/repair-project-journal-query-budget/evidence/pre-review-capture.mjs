import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import cp from 'node:child_process';

const evidence = 'openspec/changes/repair-project-journal-query-budget/evidence';
const snapshots = `${evidence}/pre-fail-snapshots-20261015-query-budget-pre`;
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const sourceManifestPath = `${evidence}/source-preservation.json`;
const prerequisiteManifestPath = 'openspec/changes/add-project-tree-and-shared-journal/evidence/ui-prerequisite-preservation.json';
const uiPrePath = 'openspec/changes/add-project-tree-and-shared-journal/evidence/pre-implementation-gate.json';
const sourceManifest = read(sourceManifestPath);
const prerequisiteManifest = read(prerequisiteManifestPath);
const uiPre = read(uiPrePath);
const check = map => Object.entries(map).filter(([file, expected]) => !fs.existsSync(file) || hash(file) !== expected).map(([file]) => file);
const integrity = {
  reviewerContext: 'fresh-read-only', reviewSession: '/root/query_budget_pre',
  head: cp.execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  baselineCommit: read('upstream/baseline.json').commit,
  currentSources: { file: sourceManifestPath, count: Object.keys(sourceManifest).length, sha256: hash(sourceManifestPath), mismatches: check(sourceManifest) },
  frozenPrerequisites: { file: prerequisiteManifestPath, count: Object.keys(prerequisiteManifest).length, sha256: hash(prerequisiteManifestPath), mismatches: check(prerequisiteManifest) },
  historicalUiPre: { file: uiPrePath, count: Object.keys(uiPre.reviewedArtifacts).length, sha256: hash(uiPrePath), mismatchesAtReview: check(uiPre.reviewedArtifacts), qualification: 'Historical UI PRE and immutable dependencies; not current UI completion or repair admission.' },
  originalWorkspaceQueryMatches: hash('packages/graph-worker/src/workspace-queries.ts') === hash(`${evidence}/workspace-queries.original.ts`)
};
if (integrity.head !== 'ff007f57ceb98d8781077014dafb220474541412' || integrity.baselineCommit !== 'be800f171172c259d4dd942346e4d247a0783738' || !integrity.originalWorkspaceQueryMatches || integrity.currentSources.mismatches.length || integrity.frozenPrerequisites.mismatches.length || integrity.historicalUiPre.mismatchesAtReview.length) throw new Error('PRE_INTEGRITY_DRIFT');
if (fs.existsSync(snapshots)) throw new Error('Snapshot destination must be new');
const fingerprints = { ...prerequisiteManifest, ...uiPre.reviewedArtifacts };
const mutable = new Set(Object.keys(sourceManifest));
for (const file of Object.keys(fingerprints)) if (/^(packages|apps|tests|docs|scripts|upstream)\//.test(file)) mutable.add(file);
const explicit = [
  'AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md',
  'docs/phase-control/CURRENT_PHASE.md', 'docs/ARCHITECTURE.md', 'docs/source-map.md', 'docs/VERIFICATION-LEDGER.md',
  'upstream/baseline.json', 'package.json', 'pnpm-lock.yaml', 'tsconfig.json', 'vitest.config.ts', 'cucumber.mjs',
  'scripts/phase-quality-gate.mjs', 'scripts/check-boundaries.mjs', 'scripts/check-specs.mjs',
  'packages/query-engine/src/index.ts', 'packages/graph-worker/src/query-service.ts', 'packages/graph-db/src/contracts.ts',
  'tests/unit/editor-query.test.ts', 'tests/unit/query-engine.test.ts', 'tests/parity/query-engine.test.ts',
  'openspec/changes/add-project-tree-and-shared-journal/proposal.md', 'openspec/changes/add-project-tree-and-shared-journal/design.md',
  'openspec/changes/add-project-tree-and-shared-journal/tasks.md', 'openspec/changes/add-project-tree-and-shared-journal/.openspec.yaml',
  'openspec/changes/add-project-tree-and-shared-journal/specs/project-journals/spec.md',
  'openspec/changes/repair-project-journal-query-budget/proposal.md', 'openspec/changes/repair-project-journal-query-budget/design.md',
  'openspec/changes/repair-project-journal-query-budget/tasks.md', 'openspec/changes/repair-project-journal-query-budget/.openspec.yaml',
  `${evidence}/admission.md`, `${evidence}/apply-before-pre.json`, `${evidence}/apply-initial.json`,
  `${evidence}/source-preservation.json`, `${evidence}/ui-predecessor-control.md`,
  `${evidence}/volume-red.log`, `${evidence}/bdd-red.log`, `${evidence}/bdd-red-2.log`, `${evidence}/bdd-red-final.log`,
  `${evidence}/typecheck-pre-final.log`, `${evidence}/strict-pre.log`, `${evidence}/audit-pre.log`,
  'tests/unit/project-journal-query-budget.test.ts', 'tests/bdd/features/project-journal-query-budget.feature', 'tests/bdd/steps/project-journal-query-budget.steps.ts'
];
for (const name of ['query-engine', 'project-journal-runtime', 'project-journal-domain', 'outliner-composition', 'outliner', 'transaction-engine']) explicit.push(`openspec/specs/${name}/spec.md`);
for (const file of explicit) mutable.add(file);
const sourceIndex = {};
for (const file of [...mutable].sort()) {
  if (!fs.existsSync(file)) throw new Error(`MISSING_REVIEWED_FILE ${file}`);
  const original = file === 'packages/graph-worker/src/workspace-queries.ts' ? `${evidence}/workspace-queries.original.ts` : file;
  const destination = `${snapshots}/${file}`;
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(original, destination);
  if (hash(destination) !== hash(file)) throw new Error(`SNAPSHOT_DRIFT ${file}`);
  sourceIndex[file] = { snapshot: destination, sha256: hash(destination) };
  delete fingerprints[file];
  fingerprints[destination] = hash(destination);
}
for (const file of [uiPrePath, prerequisiteManifestPath, `${evidence}/workspace-queries.original.ts`,
  `${evidence}/pre-review-typecheck.log`, `${evidence}/pre-review-audit.log`, `${evidence}/pre-review-strict.log`,
  'openspec/changes/add-project-tree-and-shared-journal/evidence/ui-tree-diagnostic.log',
  'openspec/changes/add-project-tree-and-shared-journal/evidence/ui-transitions-repair-1.log',
  'openspec/changes/add-project-tree-and-shared-journal/evidence/ui-pre-reload-review.md']) fingerprints[file] = hash(file);
integrity.snapshotCount = Object.keys(sourceIndex).length;
integrity.fingerprintCountBeforeReviewReport = Object.keys(fingerprints).length;
fs.writeFileSync(`${evidence}/pre-review-artifact-sources.json`, JSON.stringify(sourceIndex, null, 2) + '\n');
fs.writeFileSync(`${evidence}/pre-review-integrity.json`, JSON.stringify(integrity, null, 2) + '\n');
for (const file of [`${evidence}/pre-review-artifact-sources.json`, `${evidence}/pre-review-integrity.json`, `${evidence}/pre-review-capture.mjs`]) fingerprints[file] = hash(file);
fs.writeFileSync(`${evidence}/pre-review-fingerprints.json`, JSON.stringify(Object.fromEntries(Object.entries(fingerprints).sort()), null, 2) + '\n');
console.log(JSON.stringify(integrity, null, 2));
