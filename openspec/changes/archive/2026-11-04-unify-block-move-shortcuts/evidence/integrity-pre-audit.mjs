import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const e = 'openspec/changes/unify-block-move-shortcuts/evidence';
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const checks = [];
const failures = [];
function check(name, condition, details) {
  checks.push({ name, status: condition ? 'PASS' : 'FAIL', details });
  if (!condition) failures.push(name);
}
function hashes(name, entries) {
  const mismatches = [];
  for (const [path, expected] of entries) {
    try { const actual = sha(path); if (actual !== expected) mismatches.push({ path, expected, actual }); }
    catch (error) { mismatches.push({ path, error: String(error) }); }
  }
  check(name, mismatches.length === 0, { count: entries.length, mismatches });
}
const repair = json(e + '/integrity-repair-manifest.json');
const nav = json(e + '/navigation-extension-manifest.json');
const overlay = json(e + '/overlay-manifest.json');
const readonly = json(e + '/navigation-readonly-manifest.json');
hashes('repair checkpoint snapshots', Object.values(repair.snapshots).map(x => [x.snapshot, x.sha256]));
hashes('final implementation freeze', Object.entries(repair.frozenImplementation));
hashes('navigation checkpoint snapshots', Object.values(nav.frozen).map(x => [x.snapshot, x.sha256]));
hashes('navigation overlay snapshots', Object.values(nav.overlays).map(x => [x.snapshot, x.sha256]));
hashes('original overlay snapshots', Object.values(overlay.snapshots).map(x => [x.snapshot, x.sha256]));
hashes('navigation readonly live paths', Object.entries(readonly));
check('expected inventory sizes', Object.keys(repair.snapshots).length === 14 && Object.keys(repair.frozenImplementation).length === 17 && Object.keys(nav.frozen).length === 12 && Object.keys(nav.overlays).length === 8 && Object.keys(overlay.snapshots).length === 7 && Object.keys(readonly).length === 255);
const oldTest = 'tests/unit/block-reorder-actions.test.ts';
const baselineTest = nav.overlays[oldTest].snapshot;
const original = readFileSync(baselineTest, 'utf8');
const before = "expect(resolveBlockShortcut(key('ArrowRight'))).toBeUndefined();";
const after = "expect(resolveBlockShortcut(key('ArrowRight'))).toBe('indent');";
check('exact authorized one-line migration', original.split(before).length === 2 && original.replace(before, after) === readFileSync(oldTest, 'utf8'), { baselinePath: baselineTest, baselineSha256: sha(baselineTest), finalPath: oldTest, finalSha256: sha(oldTest), before, after });
check('distinct baseline and final identities', sha(baselineTest) === '00c2fd142040ece5b79807ac0507ba219bddd1cafba5060f2d616f9210c78674' && sha(oldTest) === 'd18277abcb2c4995168f9c42b67378472d286ac0a0a01fb9092e31221ee478dd');
const prePath = 'openspec/changes/unify-block-move-shortcuts/evidence/pre-implementation-gate.json';
const frozenExtended = json(repair.snapshots[prePath].snapshot);
const originalPre = json(nav.frozen[prePath].snapshot);
const currentMismatches = Object.entries(frozenExtended.reviewedArtifacts).filter(([p, h]) => sha(p) !== h).map(([path, expected]) => ({ path, expected, actual: sha(path) }));
check('preserved extended PRE has exactly diagnosed stale live fingerprint', Object.keys(frozenExtended.reviewedArtifacts).length === 329 && currentMismatches.length === 1 && currentMismatches[0].path === oldTest && currentMismatches[0].expected === sha(baselineTest), currentMismatches);
function resolveHistory(report, candidates, explicit = {}) {
  const resolved = {}, moved = [], missing = [];
  for (const [path, expected] of Object.entries(report.reviewedArtifacts)) {
    let target = explicit[path] ?? path;
    if (sha(target) !== expected) {
      const choice = candidates[path]?.snapshot;
      if (choice && sha(choice) === expected) target = choice;
      else { missing.push({ path, expected, actual: sha(target) }); continue; }
    }
    resolved[target] = expected;
    if (target !== path) moved.push({ path, snapshot: target, sha256: expected });
  }
  return { resolved, moved, missing };
}
const history292 = resolveHistory(originalPre, nav.frozen, { [oldTest]: baselineTest });
check('original PRE292 resolved without historical mutation', Object.keys(originalPre.reviewedArtifacts).length === 292 && history292.missing.length === 0, { count: Object.keys(originalPre.reviewedArtifacts).length, resolutions: history292.moved, missing: history292.missing });
const history329 = resolveHistory(frozenExtended, {}, { [oldTest]: baselineTest });
check('extended PRE329 resolved through immutable test baseline', history329.missing.length === 0, { count: 329, resolutions: history329.moved, missing: history329.missing });
const priorPost = json('openspec/changes/add-block-reorder-actions/evidence/post-implementation-gate.json');
const prior253 = resolveHistory(priorPost, overlay.snapshots, { [oldTest]: baselineTest });
check('preceding POST253 historical resolution', Object.keys(priorPost.reviewedArtifacts).length === 253 && prior253.missing.length === 0, { count: Object.keys(priorPost.reviewedArtifacts).length, resolutions: prior253.moved, missing: prior253.missing });
const failedPostPath = 'openspec/changes/unify-block-move-shortcuts/evidence/post-implementation-gate.json';
const failedPost = json(repair.snapshots[failedPostPath].snapshot);
check('rejected POST retained as FAIL', failedPost.gateStatus === 'FAIL' && readFileSync(e + '/post-review.md', 'utf8').includes('STALE_PRE_FINGERPRINT') && sha(failedPostPath) === repair.snapshots[failedPostPath].sha256);
const actualPre = readFileSync(e + '/phase-pre-navigation.log', 'utf8');
const historicalDesign = readFileSync(repair.snapshots['openspec/changes/unify-block-move-shortcuts/design.md'].snapshot, 'utf8');
check('historical authorization and actual PRE transition are recorded', frozenExtended.gateStatus === 'PASS' && frozenExtended.preconditions.some(x => x.includes('undefined to indent')) && historicalDesign.includes('requiring fresh PRE before that edit') && actualPre.includes('node scripts/phase-quality-gate.mjs --pre') && actualPre.includes('GATE_STATUS: PASS') && nav.additionalMutableException.originalSha256 === sha(baselineTest));
const git = args => execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.longpaths=true', ...args], { encoding: 'utf8' }).trim();
check('unchanged Git and upstream pins', git(['rev-parse', 'HEAD']) === '7f9417daae5af705e33eb17386fe169251679c41' && json('upstream/baseline.json').commit === 'be800f171172c259d4dd942346e4d247a0783738');
const control = readFileSync('docs/phase-control/CURRENT_PHASE.md', 'utf8');
check('repair planning state and disabled advancement', control.includes('PHASE_STATUS: PLANNING') && control.includes('ACTIVE_CHANGE: unify-block-move-shortcuts') && control.includes('NEXT_PHASE_ALLOWED: false') && control.includes('ARCHIVE_ALLOWED: false'));
const schema = readFileSync('scripts/phase-quality-gate.mjs', 'utf8');
check('actual machine schema inspected', schema.includes('report.reviewerContext !== "fresh-read-only"') && schema.includes('sha256(path) !== expected') && schema.includes('if (args.mode === "--pre")') && schema.includes('if (/stronger|external|astra|opus|frontier/.test(normalized)) return 4;'));
const result = { reviewSession: '2026-10-19-/root/navigation_integrity_pre', status: failures.length ? 'FAIL' : 'PASS', checks, failures, historicalBindings: { original292: history292.resolved, extended329: history329.resolved, prior253: prior253.resolved } };
writeFileSync(e + '/integrity-pre-integrity-checks.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, checks: checks.map(({ name, status, details }) => ({ name, status, count: details?.count })), failures }, null, 2));
if (failures.length) process.exitCode = 1;
