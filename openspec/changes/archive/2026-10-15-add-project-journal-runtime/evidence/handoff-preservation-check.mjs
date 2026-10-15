import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';

const evidence = 'openspec/changes/add-project-journal-runtime/evidence';
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const manifests = [
  ['prerequisite-preservation.json', false],
  ['handoff-original-sources.json', false],
  ['../tdd/deferred-admission/preserved-sources.json', true],
];
const results = manifests.map(([name, deferred]) => {
  const entries = Object.entries(JSON.parse(readFileSync(join(evidence, name), 'utf8')));
  const failures = entries.flatMap(([path, value]) => {
    const target = deferred ? value.destination : path;
    const expected = deferred ? value.sha256 : value;
    return !existsSync(target) || hash(target) !== expected ? [{ path: target, expected, actual: existsSync(target) ? hash(target) : null }] : [];
  });
  return { manifest: join(evidence, name), entries: entries.length, status: failures.length ? 'FAIL' : 'PASS', failures };
});
const originals = Object.entries(JSON.parse(readFileSync(join(evidence, 'handoff-original-sources.json'), 'utf8')));
const snapshotFailures = originals.flatMap(([path, expected]) => {
  const target = join(evidence, 'handoff-source-snapshots', path);
  return !existsSync(target) || hash(target) !== expected ? [{ path: target, expected, actual: existsSync(target) ? hash(target) : null }] : [];
});
results.push({ manifest: 'handoff-source-snapshots vs original-source hashes', entries: originals.length, status: snapshotFailures.length ? 'FAIL' : 'PASS', failures: snapshotFailures });
const change = 'openspec/changes/add-project-journal-runtime';
const paths = ['AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md', 'docs/phase-control/CURRENT_PHASE.md', 'upstream/baseline.json', ...['proposal.md', 'design.md', 'tasks.md', 'handoff-contract.md', 'specs/project-journal-runtime/spec.md'].map(path => join(change, path)), 'openspec/changes/add-project-tree-and-shared-journal/design.md', 'openspec/changes/add-project-tree-and-shared-journal/tdd.md', ...['outliner-composition','project-journal-domain','graph-data-model','transaction-engine','runtime-persistence','render-subscriptions','query-engine','tasks-journals','properties-classes','desktop-cli-runtime','compatibility-oracle'].map(name => `openspec/specs/${name}/spec.md`), ...manifests.map(([name]) => join(evidence, name)), ...originals.map(([path]) => path), ...['handoff-audit.log','handoff-strict.log','handoff-typecheck.log'].map(name => join(evidence,name))];
const reviewedArtifacts = {};
for (const path of paths) {
  const target = join(evidence, 'handoff-review-snapshots', path);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(path, target);
  reviewedArtifacts[target.replaceAll('\\', '/')] = hash(target);
}
const feature = readFileSync(join(change, 'tdd/deferred-admission/project-journals.feature'), 'utf8');
const declarations = [...feature.matchAll(/^\s+Scenario(?: Outline)?:/gm)].length;
const output = { checkedAt: new Date().toISOString(), results, originalFeatureDeclarations: declarations, reviewedArtifacts };
writeFileSync(join(evidence, 'handoff-preservation-results.json'), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify({ results, originalFeatureDeclarations: declarations, fingerprintedArtifacts: Object.keys(reviewedArtifacts).length }, null, 2));
if (results.some(result => result.status === 'FAIL')) process.exitCode = 1;
