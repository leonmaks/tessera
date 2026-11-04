import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const evidence = 'openspec/changes/retain-journal-block-height-and-inline-disclosure/evidence';
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const mismatches = [];
const frozen = JSON.parse(readFileSync(`${evidence}/preserved.json`, 'utf8')).files;
for (const [path, expected] of Object.entries(frozen)) {
  try { if (hash(path) !== expected) mismatches.push(path); } catch { mismatches.push(path); }
}
const pre = JSON.parse(readFileSync(`${evidence}/pre-implementation-gate.json`, 'utf8'));
const stalePre = Object.entries(pre.reviewedArtifacts).filter(([path, expected]) => hash(path) !== expected).map(([path]) => path);
const control = readFileSync('docs/phase-control/CURRENT_PHASE.md', 'utf8');
const base = control.match(/^BASE_COMMIT: (.+)$/m)[1].trim();
const git = args => execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.longpaths=true', ...args], {encoding:'utf8'});
const upstreamDiff = git(['diff', base, '--', 'upstream/baseline.json']);
const live = JSON.parse(readFileSync(`${evidence}/live-result.json`, 'utf8'));
const buildMatches = live.build.main === hash('dist/desktop/main.mjs') && live.build.index === hash('dist/desktop/web/index.html');
const planUnchanged = ['.openspec.yaml','proposal.md','design.md','specs/editor-ui/spec.md'].every(path => hash(`openspec/changes/retain-journal-block-height-and-inline-disclosure/${path}`) === hash(`${evidence}/pre-snapshots/openspec/changes/retain-journal-block-height-and-inline-disclosure/${path}`));
const result = {status: mismatches.length || stalePre.length || upstreamDiff || !buildMatches || !planUnchanged ? 'FAIL' : 'PASS', preservedCount:Object.keys(frozen).length, mismatches, preFingerprintCount:Object.keys(pre.reviewedArtifacts).length, stalePre, baseCommit:base, upstreamUnchanged:upstreamDiff === '', buildMatches, planUnchanged, reviewedAt:new Date().toISOString()};
writeFileSync(`${evidence}/post-integrity.json`, JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
if(result.status !== 'PASS') process.exitCode=1;
