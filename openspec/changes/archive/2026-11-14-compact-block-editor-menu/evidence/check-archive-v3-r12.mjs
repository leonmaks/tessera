import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const evidence = path.dirname(fileURLToPath(import.meta.url));
const json = name => JSON.parse(readFileSync(path.join(evidence, name), 'utf8'));
const manifest = json('archive-relocation-r12.json');
const {oldRoot, newRoot} = manifest;
const relocate = raw => { const file = raw.replaceAll(String.fromCharCode(92), '/'); return file.startsWith(oldRoot + '/') ? newRoot + file.slice(oldRoot.length) : file; };
const bytesHash = bytes => createHash('sha256').update(bytes).digest('hex');
const cache = new Map();
async function hash(file) {
  file = relocate(file);
  if (!cache.has(file)) cache.set(file, (async () => {
    if (!existsSync(file)) return null;
    const digest = createHash('sha256');
    for await (const chunk of createReadStream(file)) digest.update(chunk);
    return digest.digest('hex');
  })());
  return cache.get(file);
}
async function check(entries, label) {
  let cursor = 0, complete = 0;
  await Promise.all(Array.from({length: 8}, async () => {
    while (cursor < entries.length) {
      const [file, expected] = entries[cursor++];
      assert.equal(await hash(file), expected, label + ': ' + file);
      if (++complete % 5000 === 0) console.log(label + ' ' + complete + '/' + entries.length);
    }
  }));
}
assert(!existsSync(oldRoot), 'Active change still exists');
assert(existsSync(newRoot), 'Archive missing');
const taskPath = oldRoot + '/tasks.md';
await check(Object.entries(manifest.immutableFiles).filter(([file]) => file !== taskPath), 'Immutable archived files');
assert.equal(await hash(taskPath), manifest.tasksAfterSHA256);
assert.equal(await hash(manifest.controlPath), manifest.controlAfterSHA256);
const taskText = readFileSync(relocate(taskPath), 'utf8');
assert.equal((taskText.match(/^- \[x\]/gm) || []).length, 16);
assert.equal((taskText.match(/^- \[ \]/gm) || []).length, 0);
const control = readFileSync(manifest.controlPath, 'utf8');
for (const line of ['ACTIVE_CHANGE: archive/2026-11-14-compact-block-editor-menu', 'PHASE_STATUS: HANDOFF_REQUIRED', 'ARCHIVE_ALLOWED: false', 'NEXT_PHASE_ALLOWED: false']) assert(control.split(/\r?\n/).includes(line), line);
assert(control.includes('REVIEW_MODEL: gpt-6-astra'));
const freeze = json('implementation-freeze-r12.json');
assert.equal(await hash(oldRoot + '/evidence/implementation-freeze-r12.json'), manifest.implementationFreezeSHA256);
await check(Object.entries(freeze.files).flatMap(([file, entry]) => [[file, entry.sha256], [entry.snapshot, entry.sha256]]), 'Frozen source and snapshots');
const packet = json('post-review-inputs-r12.json');
await check(Object.entries(packet.artifactSHA256), 'POST review packet');
for (const name of ['pre-implementation-gate.json', 'post-implementation-gate.json']) {
  const gate = json(name);
  assert.equal(gate.gateStatus, 'PASS');
  assert.equal(gate.reviewerContext, 'fresh-read-only');
  assert(gate.reviewerModel.includes('gpt-6-astra'));
  await check(Object.entries(gate.reviewedArtifacts), name);
}
assert.equal(json('r12-phase-post-receipt.json').status, 'PASS');
assert.equal(json('r12-phase-post-receipt.json').exitCode, 0);
assert(readFileSync(path.join(evidence, 'r12-phase-post.log'), 'utf8').includes('GATE_STATUS: PASS'));
const sync = json('spec-sync-r12.json');
assert.equal(await hash('openspec/specs/editor-ui/spec.md'), sync.afterSHA256);
assert.equal(sync.afterSHA256, manifest.mainSpecAfterSHA256);
const beforeSpec = readFileSync(path.join(evidence, 'main-spec-before-sync.md'));
const currentSpec = readFileSync('openspec/specs/editor-ui/spec.md');
const delta = readFileSync(path.join(evidence, '../specs/editor-ui/spec.md'), 'utf8');
const body = delta.replace(/^## ADDED Requirements\r?\n/, '').replace(/^[\r\n]+/, '');
assert.equal(bytesHash(beforeSpec), sync.beforeSHA256);
assert.equal(bytesHash(Buffer.from(body)), sync.addedBodySHA256);
assert(currentSpec.subarray(0,beforeSpec.length).equals(beforeSpec));
assert.equal(currentSpec.toString('utf8'), beforeSpec.toString('utf8') + '\n' + body);
assert.equal((body.match(/^### Requirement:/gm) || []).length, 5);
assert.equal((body.match(/^#### Scenario:/gm) || []).length, 9);
const baseline = json('inherited-dirty-baseline.json'), extra = json('inherited-longpaths.json'), scope = json('scope-r12.json');
assert.equal(await hash(extra.anchor), baseline[extra.anchor]);
assert.equal(extra.anchorSHA256, baseline[extra.anchor]);
const priorRelocation = JSON.parse(readFileSync(extra.anchor, 'utf8'));
for (const [file, digest] of Object.entries(extra.entries)) {
  const original = priorRelocation.oldRoot + file.slice(priorRelocation.newRoot.length);
  assert.equal(extra.provenanceKeys[file], original);
  assert.equal(priorRelocation.immutableFiles[original], digest);
}
const allowed = file => [oldRoot + '/**', newRoot + '/**', ...scope.production, ...scope.tests, ...scope.process].some(item => item.endsWith('/**') ? file.startsWith(item.slice(0,-2)) : file === item);
const inherited = {...baseline, ...extra.entries};
await check(Object.entries(inherited).filter(([file]) => !allowed(file)), 'Inherited external files');
function git(args) {
  const result = spawnSync('git', ['-c','core.fsmonitor=false','-c','core.longpaths=true', ...args], {encoding:'utf8', maxBuffer:64*1024*1024, timeout:120000});
  assert.equal(result.status, 0, String(result.error || result.stderr));
  return result.stdout;
}
assert.equal(git(['rev-parse','HEAD']).trim(), '14bb4077f89d4c43be28e6ad2ed57914a8799fed');
assert.equal(await hash('upstream/baseline.json'), '59630cd9ee34ed05ba897a41c887c8d3f40ab08e0e33e05cb3c8e3331f44a4d8');
assert.equal(JSON.parse(readFileSync('upstream/baseline.json','utf8')).commit, 'be800f171172c259d4dd942346e4d247a0783738');
const changed = [...new Set([git(['diff','--name-only','-z','HEAD','--']), git(['ls-files','--others','--exclude-standard','-z'])].flatMap(text => text.split('\0').filter(Boolean)))];
const outside = changed.filter(file => !Object.hasOwn(inherited,file) && !allowed(file));
assert.deepEqual(outside, []);
const result = {status:'PASS', checkedAt:new Date().toISOString(), oldRootAbsent:true, newRoot,
  relocatedFiles: Object.keys(manifest.immutableFiles).length, preservedBytes:manifest.totalBytes,
  soleExistingFileUpdate:'tasks.md, checkbox 3.2 only; exact expected final SHA', tasks:'16/16',
  frozenSources:Object.keys(freeze.files).length, postReviewArtifacts:Object.keys(packet.artifactSHA256).length,
  inheritedEntries:Object.keys(inherited).length, anchoredLongPaths:Object.keys(extra.entries).length,
  sourceAndSnapshotIntegrity:'PASS', canonicalPreAndPostFingerprints:'PASS', actualHardPost:'PASS',
  exactSpecSync:'5 ADDED requirements / 9 scenarios; complete original prefix preserved',
  headUnchanged:true, gitCommitCreated:false, outside, nextPhaseAllowed:false,
  historicalTimeout:'CEM07 initial R12 30000ms timeout remains unlocalized, not repaired. Complete instrumented verify and later normal BDD passed; independent recovery disposition and POST accepted current evidence with that limitation.'};
if (!process.argv.includes('--read-only')) writeFileSync(path.join(evidence,'archive-integrity-r12.json'), JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
