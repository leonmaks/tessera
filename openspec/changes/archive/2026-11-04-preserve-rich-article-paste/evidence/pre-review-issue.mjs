import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const root = 'openspec/changes/preserve-rich-article-paste';
const evidence = `${root}/evidence`;
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const integrity = json(`${evidence}/pre-review-integrity.json`);
const checks = json(`${evidence}/pre-review-checks.json`);
if (integrity.status !== 'PASS' || checks.checks.some(check => check.status !== 'PASS')) throw new Error('Cannot issue PRE on failing evidence');
const readonly = json(`${evidence}/inherited-readonly-manifest.json`);
const baseline = json(`${evidence}/overlay-manifest.json`);
const administrative = json(`${evidence}/pre-review-snapshot-manifest.json`);
const stable = [
  'AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md', 'docs/source-map.md',
  'upstream/baseline.json', 'scripts/phase-quality-gate.mjs', 'package.json', 'playwright.config.ts', 'cucumber.mjs', 'tsconfig.json', 'tsconfig.base.json',
  'openspec/specs/editor-ui/spec.md', 'openspec/specs/parser-references/spec.md', 'openspec/specs/import-export/spec.md',
  'openspec/specs/render-subscriptions/spec.md', 'openspec/specs/outliner-composition/spec.md', 'openspec/specs/phase-quality-gates/spec.md',
  'openspec/changes/archive/2026-10-07-phase-14-rich-block-editor-core/specs/editor-ui/spec.md',
  `${root}/.openspec.yaml`, `${root}/proposal.md`, `${root}/design.md`, `${root}/specs/editor-ui/spec.md`,
  `${evidence}/capture-overlay.mjs`, `${evidence}/overlay-manifest.json`, `${evidence}/inherited-readonly-manifest.json`, `${evidence}/strict-pre.log`, `${evidence}/user-preservation.md`,
  `${evidence}/pre-review.md`, `${evidence}/pre-review-checks.json`, `${evidence}/pre-review-integrity.mjs`, `${evidence}/pre-review-integrity.json`,
  `${evidence}/pre-review-snapshot-manifest.json`, `${evidence}/pre-review-audit.log`, `${evidence}/pre-review-boundaries.log`, `${evidence}/pre-review-whitespace.log`, `${evidence}/pre-review-strict.log`, `${evidence}/pre-review-issue.mjs`
];
const reviewedArtifacts = { ...readonly };
for (const [path, hash] of Object.entries(readonly)) if (sha(path) !== hash) throw new Error(`Inherited drift: ${path}`);
for (const group of [baseline.snapshots, administrative.snapshots]) for (const binding of Object.values(group)) {
  if (sha(binding.snapshot) !== binding.sha256) throw new Error(`Snapshot drift: ${binding.snapshot}`);
  reviewedArtifacts[binding.snapshot] = binding.sha256;
}
for (const path of stable) reviewedArtifacts[path] = sha(path);
const mutableLivePaths = ['docs/phase-control/CURRENT_PHASE.md', `${root}/tasks.md`, `${evidence}/apply-progress.json`, ...Object.keys(baseline.snapshots)];
for (const path of mutableLivePaths) if (Object.hasOwn(reviewedArtifacts, path)) throw new Error(`Mutable path bound directly: ${path}`);
const report = {
  gateStatus: 'PASS', changeName: 'preserve-rich-article-paste', phase: '07', reviewerContext: 'fresh-read-only',
  reviewerModel: 'GPT-6 (Codex, frontier model family; exact serving identifier unavailable)',
  implementationModel: 'GPT-6 (Codex, frontier model family)', reviewSession: '/root/rich_paste_pre', reviewedAt: new Date().toISOString(),
  baseCommit: integrity.gitBase, upstreamPin: integrity.upstreamPin,
  preconditions: [
    'Distinct fresh read-only reviewer context; only new review evidence, administrative snapshots and this active PRE report were written.',
    'Phase07 PLANNING names one active change and exact bounded implementation/process paths; next phase and archive remain disabled.',
    'Git base and pinned upstream baseline/checkout remain unchanged; all467 inherited read-only hashes,13 immutable baselines and12 mutable source/dependency/test bytes independently verified.',
    'Previous POST466 hashes independently verified; previous reports remain immutable historical evidence, with only explicitly approved live-source exceptions resolved by matching immutable baselines after implementation.',
    'No new production/tests/dependencies exist before PRE; actual phase:pre and genuine regression-first unit/property/browser RED are required before production implementation.',
    'RP01–RP06, exact operator article, semantic clipboard parsing, additive validated canonical repair, safe bounded input, selection-local undo, semantic save/retry, layout and no-op/opaque preservation have coherent specifications and test obligations.',
    'Implementation stays behind the existing graph-worker authority and semantic save path; local DOM coordination does not change public graph/network/plugin contracts.',
    'Strict OpenSpec52/52, architecture boundaries, correct whitespace and safe machine scope audit independently passed; detailed independent integrity and command logs are fingerprinted.',
    'Mutable control/tasks/progress are reviewed through immutable administrative snapshots; approved mutable production files are bound only through original baseline snapshots.',
    'Normal user window/notes/drafts remain untouched after documented existing UI confirmation; tests use isolated profiles. No commit/archive/restart/next phase is authorized.'
  ],
  verification: checks.checks, findings: [],
  report: `${evidence}/pre-review.md`, snapshotManifest: `${evidence}/pre-review-snapshot-manifest.json`,
  reviewedArtifacts, archiveAllowed: false, nextPhaseAllowed: false,
  authorization: 'Run actual pnpm phase:pre, then the required genuine failing tests, before bounded production implementation. No transition gate was run by this reviewer.'
};
writeFileSync(`${evidence}/pre-implementation-gate.json`, JSON.stringify(report, null, 2) + '\n');
console.log(`PRE PASS issued with ${Object.keys(reviewedArtifacts).length} immutable reviewed artifacts.`);
