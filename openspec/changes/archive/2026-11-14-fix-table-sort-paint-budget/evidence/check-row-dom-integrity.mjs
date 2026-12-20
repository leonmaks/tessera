import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = 'openspec/changes/fix-table-sort-paint-budget';
const evidence = root + '/evidence';
const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const cache = new Map();
async function hash(file) {
  if (!cache.has(file)) cache.set(file, (async () => {
    if (!fs.existsSync(file)) return null;
    const h = createHash('sha256');
    for await (const bytes of fs.createReadStream(file)) h.update(bytes);
    return h.digest('hex');
  })());
  return cache.get(file);
}
function git(args) {
  const result = spawnSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.longpaths=true', ...args], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 120000,
  });
  assert.equal(result.status, 0, String(result.error || result.stderr));
  return result.stdout;
}

const baseline = read(evidence + '/inherited-baseline.json');
const old = read(evidence + '/repair-freeze.json');
const rts = read(evidence + '/rts216-repair-freeze.json');
const native = read(evidence + '/row-dom-repair-freeze.json');
const scope = read(evidence + '/row-dom-scope.json');
assert.deepEqual(Object.keys(native.files).sort(), [...scope.production, ...scope.tests].sort());
const owned = new Set([...Object.keys(old.files), ...Object.keys(rts.files), ...Object.keys(native.files)]);
let inheritedCount = 0;
for (const [file, expected] of Object.entries(baseline)) {
  if (file === 'docs/phase-control/CURRENT_PHASE.md' || owned.has(file)) continue;
  assert.equal(await hash(file), expected, 'Inherited drift: ' + file);
  inheritedCount++;
}
for (const freeze of [old, rts]) for (const [file, entry] of Object.entries(freeze.files)) {
  assert.equal(await hash(entry.snapshot), entry.sha256, 'Historical source snapshot drift: ' + entry.snapshot);
  if (file !== 'docs/ARCHITECTURE.md') assert.equal(await hash(file), entry.sha256, 'Prior repair drift: ' + file);
}
for (const [file, entry] of Object.entries(native.files)) {
  assert.equal(await hash(file), entry.sha256, 'Native repair drift: ' + file);
  assert.equal(await hash(entry.snapshot), entry.sha256, 'Native repair snapshot drift: ' + file);
}
const originalTests = read(evidence + '/sort322-original-tests-freeze.json');
for (const [file, entry] of Object.entries(originalTests.files)) {
  assert.equal(await hash(file), entry.sha256, 'Original test drift: ' + file);
  assert.equal(await hash(entry.snapshot), entry.sha256, 'Original test snapshot drift: ' + file);
}
const manifestFile = evidence + '/evidence-manifest-v8.json';
assert.equal(await hash(manifestFile), '93684a1df43c8333c9073f0b8c7f0b85f5375e62670925953cd0163093ec3c75');
const manifest = read(manifestFile);
const historicalPlanning = new Map([
  [root + '/proposal.md', evidence + '/sort322-before/proposal.md'],
  [root + '/design.md', evidence + '/sort322-before/design.md'],
  [root + '/tasks.md', evidence + '/sort322-before/tasks.md'],
  [evidence + '/pre-implementation-gate.json', evidence + '/sort322-before/pre-implementation-gate.json'],
]);
let evidenceCount = 0, evidenceBytes = 0;
for (const [file, entry] of Object.entries(manifest.files)) {
  const preserved = historicalPlanning.get(file) || file;
  assert.equal(await hash(preserved), entry.sha256, 'Historical V8 evidence drift: ' + file);
  assert.equal(fs.statSync(preserved).size, entry.bytes, 'Historical V8 evidence size drift: ' + file);
  evidenceCount++;
  evidenceBytes += entry.bytes;
}
const installed = read(evidence + '/row-dom-restored-package-verification.json');
assert.equal(installed.nativeVersion, '1.42.6');
for (const entry of Object.values(installed.files)) assert.equal(await hash(entry.file), entry.sha256, 'Installed native patch drift: ' + entry.file);
for (const entry of Object.values(installed.tools)) assert.equal(read(entry.package).version, entry.version, 'Pinned tool version drift');
const relocated = read(evidence + '/sort322-owned-databases-relocation.json');
assert.equal(relocated.status, 'PRESERVED_AND_RELOCATED');
assert.equal(relocated.files.length, 4);
let relocatedBytes = 0;
for (const entry of relocated.files) {
  assert.equal(await hash(entry.destination), entry.sha256, 'Preserved external raw database drift: ' + entry.destination);
  assert.equal(fs.statSync(entry.destination).size, entry.bytes);
  relocatedBytes += entry.bytes;
}
assert.equal(relocatedBytes, 2343849984);
const lockGuard = spawnSync(process.execPath, [evidence + '/check-row-dom-lock-v3.cjs'], { encoding: 'utf8', timeout: 30000 });
assert.equal(lockGuard.status, 0, String(lockGuard.error || lockGuard.stderr));
assert.equal(JSON.parse(lockGuard.stdout).status, 'PASS');
assert.equal(git(['rev-parse', 'HEAD']).trim(), '14bb4077f89d4c43be28e6ad2ed57914a8799fed');
assert.equal(await hash('upstream/baseline.json'), '59630cd9ee34ed05ba897a41c887c8d3f40ab08e0e33e05cb3c8e3331f44a4d8');
const changed = [...new Set([
  git(['diff', '--name-only', '-z', 'HEAD', '--']),
  git(['diff', '--cached', '--name-only', '-z', '--']),
  git(['ls-files', '--others', '--exclude-standard', '-z']),
].flatMap(value => value.split('\0').filter(Boolean)))];
const outside = changed.filter(file => !Object.hasOwn(baseline, file) && !owned.has(file) &&
  !file.startsWith(root + '/') && file !== 'docs/phase-control/CURRENT_PHASE.md');
assert.deepEqual(outside, [], 'Files outside frozen inherited/native repair scope');
const control = fs.readFileSync('docs/phase-control/CURRENT_PHASE.md', 'utf8');
assert(control.includes('ACTIVE_CHANGE: fix-table-sort-paint-budget'));
assert(control.includes('NEXT_PHASE_ALLOWED: false'));
console.log(JSON.stringify({ status: 'PASS', at: new Date().toISOString(), baselineEntries: Object.keys(baseline).length,
  inheritedEntriesVerified: inheritedCount, historicalV8EntriesVerified: evidenceCount, historicalV8Bytes: evidenceBytes,
  nativeRepairFiles: Object.keys(native.files).length, originalTests: Object.keys(originalTests.files).length,
  priorRepairSources: 'unchanged except explicitly reviewed architecture extension; all original snapshots retained',
  installedPatchAndPinnedTools: 'unchanged', relocatedRawDatabases: relocated.files.length, relocatedRawDatabaseBytes: relocatedBytes,
  allDocumentLockAndWorkspaceGuard: 'PASS', outside, nextPhaseAllowed: false }));
