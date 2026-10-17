import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const change = 'openspec/changes/grow-journal-blocks-during-input';
const evidence = `${change}/evidence`;
const target = `${evidence}/gate-publication`;
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const artifacts = {};
const plans = ['docs/phase-control/CURRENT_PHASE.md', `${change}/.openspec.yaml`, `${change}/proposal.md`, `${change}/design.md`, `${change}/tasks.md`, `${change}/specs/editor-ui/spec.md`, `${target}/repair-plan.md`];
for (const path of plans) {
  const snapshot = `${target}/pre-snapshots/${path}`;
  mkdirSync(dirname(snapshot), { recursive: true });
  copyFileSync(path, snapshot);
  artifacts[snapshot] = hash(snapshot);
}
for (const path of [
  'AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md', 'openspec/specs/editor-ui/spec.md', 'openspec/specs/phase-quality-gates/spec.md', 'upstream/baseline.json', 'scripts/phase-quality-gate.mjs',
  `${target}/as-built.json`, `${target}/history.json`, `${target}/history-integrity.json`, `${target}/pre-review-audit.mjs`, `${target}/pre-review-integrity.json`, `${target}/pre-review.md`, `${target}/pre-record.mjs`,
  `${evidence}/modes-v2/preserved.json`, `${evidence}/modes-v2/pre-implementation-gate.json`, `${evidence}/modes-v2/post-implementation-gate.json`, `${evidence}/modes-v2/post-transition-blocker.md`, `${evidence}/modes-v2/machine-post.log`, `${evidence}/modes-v2/tdd.md`, `${evidence}/modes-v2/live-before.json`, `${evidence}/modes-v2/live-after.json`, `${evidence}/modes-v2/live-observation.md`,
  ...Object.keys(JSON.parse(readFileSync(`${target}/as-built.json`, 'utf8')).files),
  ...Object.values(JSON.parse(readFileSync(`${target}/history.json`, 'utf8')).snapshots).map(item => item.snapshot),
]) artifacts[path] = hash(path);
const report = {
  gateStatus: 'PASS', reviewerContext: 'fresh-read-only',
  reviewerModel: 'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)',
  implementationModel: 'GPT-6 (Codex, frontier model family)', testFixModel: 'GPT-6 (Codex, frontier model family)',
  changeName: 'grow-journal-blocks-during-input', phase: '07', reviewSession: `/root/height_publication_pre ${new Date().toISOString()}`,
  reviewScope: 'Evidence publication repair and frozen as-built/control revalidation only; no production implementation authorization.',
  preconditions: [
    'Distinct fresh read-only context with honest inherited model family; writes only own review evidence and canonical publication of own report.',
    'Product implementation already exists; original revised independent PRE is preserved, while the earlier actual machine PRE used old canonical evidence. This late PRE cannot retroactively approve source.',
    'Active explicit repair decision restricts work to evidence/control publication; no source, tests, gate script, baseline, prior phase or user data edits.',
    'Frozen HEAD/BASE_COMMIT d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51, 8502 preserved files and 11 as-built implementation/test files independently match.',
    '103 historical snapshots and 139 original report fingerprints independently match; both live signed modes-v2 reports unchanged; failed POST and correction retained.',
    'Strict active OpenSpec validation and safe machine audit PASS; canonical routing confirmed in unchanged gate source; PLANNING uses canonical paths.',
    'Immutable planning/control snapshots describe current repair; canonical byte-for-byte publication and actual phase:pre follow this report.',
    'Separate fresh POST and actual phase:post remain required; no archive, sync, commit, next phase or new source edits authorized.'
  ],
  reviewedArtifacts: artifacts, findings: [], archiveAllowed: false, nextPhaseAllowed: false,
  temporalProvenance: 'Current late control/as-built PRE only. Original modes-v2 independent PRE predates implementation, but original actual machine PRE did not validate that revised report. This repair preserves and corrects that distinction.'
};
writeFileSync(`${target}/pre-implementation-gate.json`, `${JSON.stringify(report, null, 2)}\n`);
const old = JSON.parse(readFileSync(`${target}/history.json`, 'utf8')).snapshots[`${evidence}/pre-implementation-gate.json`];
if (hash(old.snapshot) !== old.sha256 || hash(`${evidence}/pre-implementation-gate.json`) !== old.sha256) throw new Error('Original canonical PRE not sealed unchanged before own publication');
copyFileSync(`${target}/pre-implementation-gate.json`, `${evidence}/pre-implementation-gate.json`);
const publication = { status: 'PASS', source: `${target}/pre-implementation-gate.json`, canonical: `${evidence}/pre-implementation-gate.json`, sha256: hash(`${target}/pre-implementation-gate.json`), canonicalSha256: hash(`${evidence}/pre-implementation-gate.json`), reviewedArtifacts: Object.keys(artifacts).length };
if (publication.sha256 !== publication.canonicalSha256) throw new Error('Canonical copy mismatch');
writeFileSync(`${target}/pre-publication.json`, `${JSON.stringify(publication, null, 2)}\n`);
console.log(JSON.stringify(publication));
try {
  const output = execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['phase:pre'], { encoding: 'utf8', shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  writeFileSync(`${target}/machine-pre.log`, output);
  console.log(output);
} catch (error) {
  writeFileSync(`${target}/machine-pre.log`, `${error.stdout ?? ''}${error.stderr ?? ''}`);
  throw error;
}
