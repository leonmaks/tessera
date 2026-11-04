import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';

const root = 'openspec/changes/unify-block-move-shortcuts', e = root + '/evidence';
const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const repair = json(e + '/integrity-repair-manifest.json');
const integrity = json(e + '/integrity-pre-integrity-checks.json');
const checks = json(e + '/integrity-pre-review-checks.json');
if (integrity.status !== 'PASS' || checks.checks.some(x => x.status !== 'PASS')) throw Error('Independent checks must pass');
for (const [p, h] of Object.entries(repair.frozenImplementation)) if (sha(p) !== h) throw Error('Final source freeze changed: ' + p);
for (const { snapshot, sha256 } of Object.values(repair.snapshots)) if (sha(snapshot) !== sha256) throw Error('Historical checkpoint changed: ' + snapshot);
const oldPrePath = e + '/pre-implementation-gate.json';
if (sha(oldPrePath) !== repair.snapshots[oldPrePath].sha256) throw Error('Original active PRE no longer equals preserved original');
const administrative = [
  'docs/phase-control/CURRENT_PHASE.md', root + '/tasks.md', e + '/status.json',
  e + '/apply-progress.json', e + '/navigation-status.json', e + '/navigation-apply.json',
  e + '/verification-status.json', e + '/verification-apply.json', e + '/openspec-verification.md',
];
const snapshots = {};
for (const p of administrative) {
  const snapshot = e + '/integrity-pre-snapshots/' + p;
  mkdirSync(dirname(snapshot), { recursive: true });
  copyFileSync(p, snapshot);
  snapshots[p] = { snapshot, sha256: sha(snapshot) };
}
const manifest = { reviewSession: integrity.reviewSession, snapshots, finalImplementation: repair.frozenImplementation, historicalRepairManifest: e + '/integrity-repair-manifest.json', historicalBindings: integrity.historicalBindings };
writeFileSync(e + '/integrity-pre-snapshot-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
const reviewedArtifacts = {};
for (const group of Object.values(integrity.historicalBindings)) for (const [p, h] of Object.entries(group)) {
  if (administrative.includes(p)) continue;
  if (reviewedArtifacts[p] && reviewedArtifacts[p] !== h) throw Error('Conflicting identity: ' + p);
  reviewedArtifacts[p] = h;
}
for (const { snapshot, sha256 } of [...Object.values(snapshots), ...Object.values(repair.snapshots)]) reviewedArtifacts[snapshot] = sha256;
Object.assign(reviewedArtifacts, repair.frozenImplementation);
for (const p of [
  'AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md',
  'upstream/baseline.json', 'scripts/phase-quality-gate.mjs', 'openspec/specs/phase-quality-gates/spec.md',
  'openspec/specs/editor-ui/spec.md', 'openspec/specs/outliner/spec.md', 'openspec/specs/render-subscriptions/spec.md',
  root + '/proposal.md', root + '/design.md', root + '/specs/editor-ui/spec.md',
  ...['pre-fingerprint-repair.md', 'integrity-repair-manifest.json', 'navigation-plan-repair.md',
    'navigation-extension-manifest.json', 'navigation-readonly-manifest.json', 'overlay-manifest.json',
    'phase-pre-navigation.log', 'navigation-red.log', 'navigation-browser-red.log',
    'integrity-pre-review.md', 'integrity-pre-review-checks.json', 'integrity-pre-integrity-checks.json',
    'integrity-pre-audit-first.json', 'integrity-pre-audit.mjs', 'integrity-pre-finalize.mjs',
    'integrity-pre-snapshot-manifest.json'].map(p => e + '/' + p),
]) reviewedArtifacts[p] = sha(p);
for (const [p, h] of Object.entries(reviewedArtifacts)) if (sha(p) !== h) throw Error('New PRE artifact mismatch: ' + p);
const report = {
  gateStatus: 'PASS', reviewerContext: 'fresh-read-only',
  reviewerModel: 'GPT-6 (Codex, frontier model family; exact serving identifier unavailable)',
  implementationModel: 'GPT-6 (Codex, frontier model family)',
  changeName: 'unify-block-move-shortcuts', phase: '07', reviewSession: integrity.reviewSession,
  baseCommit: '7f9417daae5af705e33eb17386fe169251679c41', upstreamCommit: 'be800f171172c259d4dd942346e4d247a0783738',
  reviewPurpose: 'Evidence-only repair after STALE_PRE_FINGERPRINT; historical implementation authorization is preserved rather than retroactively granted.',
  reviewedArtifacts: Object.fromEntries(Object.entries(reviewedArtifacts).sort(([a], [b]) => a.localeCompare(b))),
  preconditions: [
    'Distinct fresh read-only reviewer read required policy/spec/planning/baseline and actual machine schema; honest GPT-6 Codex frontier-family identity with no invented exact serving id.',
    'Original extended PRE329 and rejected POST FAIL preserved byte-for-byte in14 repair checkpoint snapshots. The active PRE is a new independent report, not an edited historical expected hash.',
    'Historical extended PRE and actual phase-pre-navigation.log authorized the one-line AltRight undefined-to-indent assertion migration before implementation. This process PRE grants no retroactive production authority.',
    'Original PRE292, extended PRE329 and preceding POST253 independently resolve to exact immutable historical identities;255 live read-only paths and12 horizontal/8 navigation/7 original overlays match.',
    'Baseline test00c2fd142040ece5b79807ac0507ba219bddd1cafba5060f2d616f9210c78674 is bound through its immutable navigation overlay. Final live testd18277abcb2c4995168f9c42b67378472d286ac0a0a01fb9092e31221ee478dd is separately bound. Exact whole-file one-line transformation verified.',
    'All17 final source/test hashes are frozen and directly fingerprinted. No source/test/new behavior/baseline/schema/protocol/dependency edits are authorized.',
    'Independent integrity audit PASS, safe audit PASS, strict OpenSpec51/51 PASS, architecture boundaries PASS and cr-at-eol whitespace PASS. Safe audit alone does not validate PRE freshness.',
    'Mutable control/tasks/status/progress/verification admin is bound through9 immutable new snapshots. After actual phase:pre, admin may record VERIFICATION and correct stale PRE329-valid/6-of7 statements; historical originals remain unchanged.',
    'Existing final acceptance logs remain for separate POST certification only while the17 final hashes match; this reviewer did not rerun full acceptance or actual transition gates.',
    'Implementer must run actual phase:pre, correct admin records, obtain distinct fresh POST, then actual phase:post/final audit. Historical FAIL remains unchanged; no archive, commit, normal application/profile interaction/restart or next phase.'
  ],
  findings: [], actualPhasePreRunByReviewer: false, actualPhasePostRunByReviewer: false,
  archiveAllowed: false, nextPhaseAllowed: false,
  historicalPreReport: repair.snapshots[oldPrePath].snapshot,
  historicalFailedPostReport: repair.snapshots[e + '/post-implementation-gate.json'].snapshot,
  reviewReport: e + '/integrity-pre-review.md', snapshotManifest: e + '/integrity-pre-snapshot-manifest.json'
};
writeFileSync(oldPrePath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: 'PASS', reviewedArtifactCount: Object.keys(reviewedArtifacts).length, administrativeSnapshotCount: Object.keys(snapshots).length, frozenSourceTestCount: Object.keys(repair.frozenImplementation).length }, null, 2));
