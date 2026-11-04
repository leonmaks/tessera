import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const root = 'openspec/changes/preserve-rich-article-paste';
const evidence = `${root}/evidence`;
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const git = args => execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.longpaths=true', ...args], { encoding: 'utf8' }).trim();
const readonly = json(`${evidence}/inherited-readonly-manifest.json`);
const overlay = json(`${evidence}/overlay-manifest.json`);
const findings = [];
for (const [path, hash] of Object.entries(readonly)) {
  if (!existsSync(path) || sha(path) !== hash) findings.push(`Inherited read-only drift: ${path}`);
}
const liveBaselineChecks = [];
for (const [path, binding] of Object.entries(overlay.snapshots)) {
  if (!existsSync(binding.snapshot) || sha(binding.snapshot) !== binding.sha256) findings.push(`Snapshot drift: ${binding.snapshot}`);
  if (path !== 'docs/phase-control/CURRENT_PHASE.md') {
    if (!existsSync(path) || sha(path) !== binding.sha256) findings.push(`Production/dependency/test changed before PRE: ${path}`);
    liveBaselineChecks.push(path);
  }
}
const priorPath = 'openspec/changes/unify-block-move-shortcuts/evidence/post-implementation-gate.json';
const prior = json(priorPath);
const historicalBindings = [];
for (const [path, hash] of Object.entries(prior.reviewedArtifacts)) {
  if (existsSync(path) && sha(path) === hash) continue;
  const binding = overlay.snapshots[path];
  if (binding && sha(binding.snapshot) === hash) historicalBindings.push({ path, historicalPath: binding.snapshot, sha256: hash });
  else findings.push(`Preceding POST artifact unresolved: ${path}`);
}
const newPaths = ['packages/editor-ui/src/rich-document-adapter.ts', 'packages/editor-ui/src/article-paste.ts', 'tests/unit/rich-article.test.ts', 'tests/property/rich-article.test.ts', 'tests/e2e/rich-article-paste.spec.ts', 'tests/fixtures/rich-article.ts', 'tests/bdd/features/rich-article-paste.feature', 'tests/bdd/steps/rich-article-paste.steps.ts'];
for (const path of newPaths) if (existsSync(path)) findings.push(`New implementation path exists before PRE: ${path}`);
const expectedBase = '7f9417daae5af705e33eb17386fe169251679c41';
const expectedPin = 'be800f171172c259d4dd942346e4d247a0783738';
if (git(['rev-parse', 'HEAD']) !== expectedBase || overlay.gitBase !== expectedBase) findings.push('Git baseline changed');
if (json('upstream/baseline.json').commit !== expectedPin || git(['-C', '.reference/logseq', 'rev-parse', 'HEAD']) !== expectedPin) findings.push('Upstream pin drift');
const controlText = readFileSync('docs/phase-control/CURRENT_PHASE.md', 'utf8');
if (!controlText.includes('PHASE_STATUS: PLANNING') || !controlText.includes('ACTIVE_CHANGE: preserve-rich-article-paste') || !controlText.includes('NEXT_PHASE_ALLOWED: false') || !controlText.includes('ARCHIVE_ALLOWED: false')) findings.push('Control state inconsistent');
if (prior.gateStatus !== 'PASS' || prior.reviewerContext !== 'fresh-read-only' || Object.keys(prior.reviewedArtifacts).length !== 466) findings.push('Prior POST identity/status/count differs');
const snapshots = {};
for (const path of ['docs/phase-control/CURRENT_PHASE.md', `${root}/tasks.md`, `${evidence}/apply-progress.json`]) {
  const snapshot = `${evidence}/pre-review-snapshots/${path}`;
  mkdirSync(dirname(snapshot), { recursive: true });
  copyFileSync(path, snapshot);
  snapshots[path] = { snapshot, sha256: sha(snapshot) };
}
writeFileSync(`${evidence}/pre-review-snapshot-manifest.json`, JSON.stringify({ reviewSession: '/root/rich_paste_pre', snapshots }, null, 2) + '\n');
const result = { status: findings.length ? 'FAIL' : 'PASS', reviewSession: '/root/rich_paste_pre', gitBase: expectedBase, upstreamPin: expectedPin, readonlyCount: Object.keys(readonly).length, baselineSnapshotCount: Object.keys(overlay.snapshots).length, unchangedMutableBaselinePaths: liveBaselineChecks, priorPostPath: priorPath, priorPostArtifactCount: Object.keys(prior.reviewedArtifacts).length, historicalBindings, newImplementationPathsAbsent: newPaths, administrativeSnapshotCount: Object.keys(snapshots).length, findings };
writeFileSync(`${evidence}/pre-review-integrity.json`, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
process.exitCode = findings.length ? 1 : 0;
