import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
const r = 'openspec/changes/create-nested-sections-at-caret', e = r + '/evidence';
const hash = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const read = p => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const stage = process.argv[2];
if (!/^(pre(?:-r[0-9]+)?|post)$/.test(stage)) throw Error('Specify a review stage');
const manifestPath = e + '/' + stage + '-manifest.json';
if (existsSync(manifestPath)) throw Error('Do not overwrite reviewed evidence');
const own = read(e + '/starting-sources.json'), inherited = read(e + '/inherited-dirty-baseline.json').fingerprints;
for (const [p, expected] of Object.entries(inherited)) {
  if ((existsSync(p) ? hash(p) : null) !== expected) throw Error('Inherited change drift: ' + p);
}
if (stage.startsWith('pre')) for (const p of ['apps/web/src/main.tsx','packages/editor-ui/src/rich-section-extension.ts']) {
  const expected = stage === 'pre-r4' ? read(e + '/pre-repair-production.json')[p] : own[p];
  if (hash(p) !== expected) throw Error('Production changed before PRE: ' + p);
}
const evidence = readdirSync(e, { withFileTypes: true })
  .filter(x => x.isFile() && x.name !== 'post-implementation-gate.json').map(x => e + '/' + x.name);
const source = new Set([
  ...Object.keys(own), ...evidence,
  ...['.openspec.yaml','proposal.md','design.md','tasks.md','tdd.md','bdd/rich-section-insertion.feature','specs/editor-ui/spec.md'].map(p => r+'/'+p),
  'AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md',
  'docs/phase-control/CURRENT_PHASE.md','upstream/baseline.json','openspec/specs/editor-ui/spec.md',
  'tests/fixtures/parity/rich-editor-section/run-native.mjs','tests/fixtures/parity/rich-editor-section/native_oracle.cljs',
]);
const manifest = {};
for (const p of source) {
  const short = p.startsWith(r+'/') ? 'change/' + p.slice(r.length+1) : p;
  const snapshot = e + '/' + stage + '-snapshots/' + short + (short.endsWith('.log') ? '.txt' : '');
  if (existsSync(snapshot)) throw Error('Snapshot exists: ' + snapshot);
  mkdirSync(dirname(snapshot), { recursive: true });
  copyFileSync(p, snapshot);
  manifest[snapshot] = { source: p, sha256: hash(snapshot) };
}
writeFileSync(manifestPath, JSON.stringify(manifest,null,2)+'\n', { flag: 'wx' });
console.log(JSON.stringify({ inherited: Object.keys(inherited).length, snapshots: source.size, manifestSha256: hash(manifestPath) }));
