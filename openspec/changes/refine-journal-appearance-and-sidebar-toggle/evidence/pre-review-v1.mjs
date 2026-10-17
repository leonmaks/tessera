import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';

const change = 'refine-journal-appearance-and-sidebar-toggle';
const base = 'c7211eead6bab7e03a0d816d57b0472f6899a057';
const root = `openspec/changes/${change}`;
const evidence = `${root}/evidence`;
const snapshots = `${evidence}/pre-review-v1-snapshots`;
mkdirSync(snapshots, { recursive: true });
const hashes = {};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const reviewed = file => { hashes[file] = hash(readFileSync(file)); };
const snapshot = (source, bytes) => {
  const target = `${snapshots}/${source.replaceAll('/', '__')}.snapshot`;
  writeFileSync(target, bytes);
  reviewed(target);
  return { source, snapshot: target, sha256: hashes[target] };
};
const git = args => execFileSync('git', ['-c', 'core.longpaths=true', '-c', 'core.fsmonitor=false', ...args]);
if (git(['rev-parse', 'HEAD']).toString().trim() !== base) throw new Error('Frozen baseline changed');
const mutablePlans = [
  'docs/phase-control/CURRENT_PHASE.md',
  `${root}/.openspec.yaml`, `${root}/proposal.md`, `${root}/design.md`, `${root}/tasks.md`, `${root}/specs/editor-ui/spec.md`,
];
const planningSnapshots = mutablePlans.map(file => snapshot(file, readFileSync(file)));
const dependencies = [
  'AGENTS.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md',
  'docs/IMPLEMENTATION-ROADMAP.md', 'upstream/baseline.json', 'openspec/specs/editor-ui/spec.md',
  'openspec/changes/set-default-system-font-stack/specs/editor-ui/spec.md',
  'openspec/changes/set-default-system-font-stack/design.md',
  'openspec/changes/retain-journal-block-height-and-inline-disclosure/specs/editor-ui/spec.md',
  'openspec/changes/grow-journal-blocks-during-input/specs/editor-ui/spec.md',
];
const dependencySnapshots = dependencies.map(file => snapshot(file, readFileSync(file)));
const baselinePaths = [
  'apps/web/src/main.tsx', 'apps/web/src/style.css', 'apps/desktop/src/main.ts',
  'packages/desktop-cli-runtime/src/shell-routes.ts',
  'tests/e2e/basic-journal-blocks.spec.ts', 'tests/e2e/journal-height-modes.spec.ts',
  'tests/e2e/sidebar-resize.spec.ts', 'scripts/phase-quality-gate.mjs',
  'scripts/build-desktop.mjs', 'scripts/package-desktop.mjs', 'vite.config.ts', 'cucumber.mjs',
];
const baselineSnapshots = baselinePaths.map(file => {
  const bytes = git(['show', `${base}:${file}`]);
  const textHash = value => hash(value.toString('utf8').replaceAll('\r\n', '\n'));
  if (textHash(bytes) !== textHash(readFileSync(file))) throw new Error(`Production/dependency changed before PRE: ${file}`);
  return snapshot(file, bytes);
});
const commandResults = [];
for (const [label, script, args] of [
  ['strict-active', './node_modules/@fission-ai/openspec/bin/openspec.js', ['validate', change, '--strict']],
  ['safe-audit', './scripts/phase-quality-gate.mjs', ['--audit']],
]) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  const log = `${evidence}/pre-review-v1-${label}.log`;
  writeFileSync(log, `${result.stdout ?? ''}${result.stderr ?? ''}`);
  reviewed(log);
  commandResults.push({ command: label === 'strict-active' ? `pnpm exec openspec validate ${change} --strict` : 'pnpm check:phase-gate', status: result.status === 0 ? 'PASS' : 'FAIL', exitCode: result.status, evidence: log });
  if (result.status !== 0) throw new Error(`${label} failed; no PRE PASS may be emitted`);
}
const manifest = `${evidence}/pre-review-v1-manifest.json`;
writeFileSync(manifest, JSON.stringify({ baseCommit: base, planningSnapshots, dependencySnapshots, baselineSnapshots }, null, 2) + '\n');
reviewed(manifest);
const review = `${evidence}/pre-review-v1.md`;
writeFileSync(review, `# Fresh read-only PRE review\n\nVerdict: PASS\n\nChange: ${change}; phase 07; baseline ${base}.\nReviewer: GPT-6 (Codex, frontier model family). Exact serving model ID is unavailable; no Qwen/DeepSeek identity is claimed. Session: /root/appearance_pre, a distinct fresh read-only review context. Only this review's evidence was written.\n\n## Findings\n\nNo blocking findings. Scope authorizes exactly the requested presentation changes, bundled font files and OFL notice, the desktop WOFF2 MIME mapping and relevant browser/BDD regressions. Prior appearance contracts are explicitly superseded by the operator decision; graph/domain/RPC contracts are unchanged.\n\nThe renderer already owns global optional-storage visibility and per-section session widths. Reusing that toggle while retaining a closed side-by-side divider avoids a new authority. Existing resize geometry and overlay rules remain dependencies. The proposed closed hit region stays entirely after the 48px activity bar and closed pointer-down cannot alter remembered width. Keyboard activation is explicitly planned.\n\nVite's existing asset/public copying supports local WOFF2 and license packaging. The desktop resolver already serves existing contained assets and CSP permits self fonts, so one MIME entry suffices without changing the resolver/security contract. No build-script, package dependency or graph adapter changes are authorized.\n\nThe plan names RED-before-production, real browser/BDD checks for all five changes, actual loaded normal/italic Cyrillic Inter after fonts.ready/offline/reload, retained automatic/fixed clipping behavior, divider custom width/single click/reload/section/zoom/keyboard/storage/overlay cases and unchanged graph snapshots. Existing color expectations may change only where the explicit product decision supersedes blue. Existing geometry, documents, UUIDs and revisions remain regression contracts.\n\n## Conditions for implementation and acceptance\n\n1. Obtain actual machine PRE PASS before any production edit. This review authorizes only frozen scope and behavior, not archive or the next phase.\n2. Record genuine failing browser regressions before production. Verify loaded font glyphs rather than relying only on computed family or FontFaceSet.check, and verify packaged offline assets plus unmodified OFL/provenance/hash records.\n3. Preserve sidebar drag bounds, activity reachability and section width lifetimes; document any broader lifecycle repair in amended scope followed by fresh PRE.\n4. Complete focused checks, BDD, all 19 existing journal cases, sidebar/menu/layout regressions, pnpm verify, pinned parity with honest test-double limitations, strict OpenSpec validation and desktop/font smoke, then fresh POST and machine POST.\n5. Freeze planning snapshots as evidence. An actual change to behavior/scope/plans requires fresh review; snapshotting is not permission to bypass review.\n\n## Verification\n\nStrict active OpenSpec validation: PASS. Safe phase audit: PASS. HEAD equals the frozen baseline; production, existing tests, gate/build/runtime dependencies are unchanged. Git status using longpaths=true and fsmonitor=false shows only phase control and the active change; default Windows Git emitted false long-path archive deletions, which the independently configured status excludes. No test/parity/POST success is claimed at PRE.\n\nMutable plans/control and the baseline sources have immutable snapshots in the manifest. The canonical report fingerprints those snapshots, this report, manifest and command logs, with no source hashes intended to become stale during implementation and no self/alias hash cycles.\n`);
reviewed(review);
writeFileSync(`${evidence}/pre-implementation-gate.json`, JSON.stringify({
  gateStatus: 'PASS', reviewerContext: 'fresh-read-only',
  reviewerModel: 'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)',
  implementationModel: 'GPT-6 (Codex, frontier model family)',
  changeName: change, phase: '07', baseCommit: base,
  reviewSession: '/root/appearance_pre:2026-10-17:pre-review-v1:fresh-read-only',
  reviewedArtifacts: hashes,
  preconditions: [
    'Distinct fresh read-only reviewer context; only own evidence and canonical PRE report written.',
    'Roadmap phase07, AGENTS, quality/model policy, relevant editor-ui/dependency specs and pinned upstream baseline inspected.',
    'One active change; baseline frozen at c7211eead6bab7e03a0d816d57b0472f6899a057; production unchanged before PRE.',
    'Exact source/font/license/desktop MIME/test and process scope approved; no graph/domain/protocol change or model escalation conflict.',
    'Operator-selected bundled Inter without fallbacks explicitly supersedes previous appearance choices.',
    'Observable BDD/browser RED-before-production plan covers typography, appearance, divider gestures, persisted visibility/session widths and unchanged graph invariants.',
    'Strict active OpenSpec validation and safe audit PASS; actual machine PRE must precede production.',
    'Mutable control/plans and baseline sources fingerprinted through immutable snapshots; no self-reference cycles.',
  ],
  findings: [], verification: commandResults,
  implementationAllowedAfterMachinePre: true, archiveAllowed: false, nextPhaseAllowed: false,
}, null, 2) + '\n');
console.log('PRE REVIEW: PASS; canonical report written.');
