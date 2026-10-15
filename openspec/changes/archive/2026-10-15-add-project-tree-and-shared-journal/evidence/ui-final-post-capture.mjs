import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const change = 'openspec/changes/add-project-tree-and-shared-journal';
const evidence = `${change}/evidence`;
const snapshots = `${evidence}/ui-final-post-snapshots`;
if (fs.existsSync(snapshots)) throw new Error('Refuse to overwrite independent snapshots');
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const normalize = value => Array.isArray(value) ? value.map(item => [item.path, item.sha256]) : Object.entries(value);
const primaryPath = `${evidence}/pre-implementation-gate.json`;
const primary = read(primaryPath);
const effective = read(`${evidence}/ui-effective-prerequisite-preservation.json`);
const candidate = read(`${evidence}/ui-candidate-r2-sources.json`);
const expected = new Map([...normalize(primary.reviewedArtifacts), ...normalize(effective), ...normalize(candidate)]);
const checkedReports = [{ path: primaryPath, sha256: hash(primaryPath), artifacts: Object.keys(primary.reviewedArtifacts).length }];
for (const name of ['ui-bdd-fixture-pre.json', 'ui-pj37-binding-pre.json', 'ui-desktop-fixture-pre.json', 'ui-desktop-history-given-pre.json']) {
  const p = `${evidence}/${name}`, report = read(p), entries = normalize(report.reviewedArtifacts);
  for (const [source, sha256] of entries) expected.set(source, sha256);
  checkedReports.push({ path: p, sha256: hash(p), artifacts: entries.length });
}
for (const kind of ['pre', 'post']) {
  const archive = 'openspec/changes/archive/2026-10-15-repair-project-journal-query-budget/';
  const p = `${archive}evidence/${kind}-implementation-gate.json`, report = read(p), entries = normalize(report.reviewedArtifacts);
  for (const [source, sha256] of entries) expected.set(source.replace(/^openspec\/changes\/repair-project-journal-query-budget\//, archive), sha256);
  checkedReports.push({ path: p, sha256: hash(p), artifacts: entries.length });
}
const integrityFailures = [...expected].filter(([source, sha256]) => !fs.existsSync(source) || !fs.statSync(source).size || hash(source) !== sha256);
if (integrityFailures.length) throw new Error(JSON.stringify(integrityFailures));
const sources = new Set(Object.keys(read(`${evidence}/ui-return-pre-v2-snapshots/source-snapshots.json`)).filter(p => !p.includes('/evidence/') && !p.includes('/archive/')));
const control = fs.readFileSync('docs/phase-control/CURRENT_PHASE.md', 'utf8');
const scope = control.split('IMPLEMENTATION_SCOPE:')[1].split('PROCESS_CONTROL_SCOPE:')[0];
for (const line of scope.split(/\r?\n/)) if (line.startsWith('- ') && fs.existsSync(line.slice(2))) sources.add(line.slice(2));
for (const [source] of expected) if (!source.includes('/evidence/') && !source.includes('/archive/')) sources.add(source);
for (const name of fs.readdirSync(change)) {
  const p = `${change}/${name}`;
  if (fs.statSync(p).isFile()) sources.add(p);
}
sources.add(`${change}/specs/project-journals/spec.md`);
sources.add(`${change}/bdd/project-journals.feature`);
sources.add(primaryPath);
for (const p of ['docs/phase-control/CURRENT_PHASE.md', 'docs/ARCHITECTURE.md', 'docs/VERIFICATION-LEDGER.md', 'docs/source-map.md', 'AGENTS.md', 'upstream/baseline.json']) sources.add(p);
const sourceMap = {}, artifacts = {};
for (const source of [...sources].sort()) {
  const destination = `${snapshots}/${source}`;
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination, fs.constants.COPYFILE_EXCL);
  const sha256 = hash(source);
  sourceMap[source] = { snapshot: destination, sha256, bytes: fs.statSync(source).size };
  artifacts[destination] = sha256;
}
for (const [source, sha256] of expected) if (!sources.has(source)) artifacts[source] = sha256;
for (const name of fs.readdirSync(evidence)) {
  const p = `${evidence}/${name}`;
  if (fs.statSync(p).isFile() && name !== 'post-implementation-gate.json' && !sources.has(p)) artifacts[p] = hash(p);
}
const manifest = `${snapshots}/source-snapshots.json`;
fs.writeFileSync(manifest, JSON.stringify(sourceMap, null, 2) + '\n', { flag: 'wx' });
artifacts[manifest] = hash(manifest);
const snapshotDrift = Object.entries(sourceMap).filter(([source, item]) => hash(source) !== item.sha256 || hash(item.snapshot) !== item.sha256 || !fs.statSync(item.snapshot).size);
const artifactDrift = Object.entries(artifacts).filter(([p, sha256]) => !fs.statSync(p).size || hash(p) !== sha256);
if (snapshotDrift.length || artifactDrift.length) throw new Error(JSON.stringify({ snapshotDrift, artifactDrift }));
const integrity = { checkedAt: new Date().toISOString(), checkedReports, expectedArtifacts: expected.size,
  effectivePrerequisites: Object.keys(effective).length, candidateSources: Object.keys(candidate).length,
  sourceSnapshots: Object.keys(sourceMap).length, snapshotDrift, artifactDrift,
  primaryPreSha256: hash(primaryPath), originalFeatureSha256: hash('tests/bdd/features/project-journals.feature'),
  currentControl: 'VERIFICATION', verdict: 'FAIL', archiveAllowed: false, nextPhaseAllowed: false };
const integrityPath = `${evidence}/ui-final-post-integrity.json`;
fs.writeFileSync(integrityPath, JSON.stringify(integrity, null, 2) + '\n', { flag: 'wx' });
artifacts[integrityPath] = hash(integrityPath);
fs.writeFileSync(`${evidence}/ui-final-post-reviewed-artifacts.json`, JSON.stringify(artifacts, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ artifacts: Object.keys(artifacts).length, snapshots: Object.keys(sourceMap).length,
  sourceDrift: snapshotDrift.length, artifactDrift: artifactDrift.length, primaryPreSha256: hash(primaryPath) }));
