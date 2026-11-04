import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const base = 'openspec/changes/grow-journal-blocks-during-input/evidence';
const target = `${base}/gate-publication`;
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const preserved = json(`${base}/modes-v2/preserved.json`).files;
const asBuilt = json(`${target}/as-built.json`).files;
const history = json(`${target}/history.json`).snapshots;
const findings = [];
const frozenHead = 'd5fa807e6acd4f8f804c4cee58ecfe2897fe7f51';
if (execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() !== frozenHead) findings.push('HEAD drift');
const control = readFileSync('docs/phase-control/CURRENT_PHASE.md', 'utf8');
for (const field of ['ACTIVE_CHANGE: grow-journal-blocks-during-input', 'ACTIVE_PHASE: 07', 'PHASE_STATUS: PLANNING', `BASE_COMMIT: ${frozenHead}`, 'NEXT_PHASE_ALLOWED: false', 'ARCHIVE_ALLOWED: false', `PRE_IMPLEMENTATION_GATE: ${base}/pre-implementation-gate.json`, `POST_IMPLEMENTATION_GATE: ${base}/post-implementation-gate.json`]) if (!control.includes(field)) findings.push(`control: ${field}`);
for (const [path, expected] of Object.entries(preserved)) if (hash(path) !== expected) findings.push(`preserved: ${path}`);
for (const [path, expected] of Object.entries(asBuilt)) if (hash(path) !== expected) findings.push(`as-built: ${path}`);
for (const [path, item] of Object.entries(history)) if (hash(item.snapshot) !== item.sha256) findings.push(`history: ${path}`);
const reports = [`${base}/pre-implementation-gate.json`, `${base}/modes-v2/pre-implementation-gate.json`, `${base}/modes-v2/post-implementation-gate.json`];
let fingerprints = 0;
for (const path of reports) {
  for (const [artifact, expected] of Object.entries(json(history[path].snapshot).reviewedArtifacts)) {
    fingerprints++;
    if (!history[artifact] || hash(history[artifact].snapshot) !== expected) findings.push(`historical report: ${artifact}`);
  }
}
for (const path of reports.slice(1)) if (hash(path) !== history[path].sha256) findings.push(`signed report changed: ${path}`);
// Canonical PRE may become this reviewer's fresh report; the original remains sealed in history.
const result = { status: findings.length ? 'FAIL' : 'PASS', frozenHead, preserved: Object.keys(preserved).length, asBuilt: Object.keys(asBuilt).length, historicalSnapshots: Object.keys(history).length, originalFingerprints: fingerprints, findings };
writeFileSync(`${target}/pre-review-integrity.json`, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result));
if (findings.length) process.exitCode = 1;
