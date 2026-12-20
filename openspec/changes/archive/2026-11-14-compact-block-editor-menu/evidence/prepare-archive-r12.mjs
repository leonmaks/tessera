import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readdir, lstat } from 'node:fs/promises';
import path from 'node:path';

const oldRoot = 'openspec/changes/compact-block-editor-menu';
const newRoot = 'openspec/changes/archive/2026-11-14-compact-block-editor-menu';
const evidence = oldRoot + '/evidence';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = name => JSON.parse(readFileSync(evidence + '/' + name, 'utf8'));
assert(!existsSync(newRoot), 'Archive target already exists');
assert.equal(json('r12-phase-post-receipt.json').status, 'PASS');
assert.equal(json('post-implementation-gate.json').gateStatus, 'PASS');
assert.equal(json('spec-sync-verification-r12.json').status, 'PASS');
for (const [file, entry] of Object.entries(json('implementation-freeze-r12.json').files)) {
  assert.equal(sha(readFileSync(file)), entry.sha256, file);
  assert.equal(sha(readFileSync(entry.snapshot)), entry.sha256, entry.snapshot);
}
const controlPath = 'docs/phase-control/CURRENT_PHASE.md';
const controlBefore = readFileSync(controlPath);
let controlAfter = controlBefore.toString('utf8');
function replaceOnce(before, after) {
  assert.equal(controlAfter.split(before).length, 2, 'Expected one control occurrence: ' + before);
  controlAfter = controlAfter.replace(before, after);
}
replaceOnce('# Compact block editor menu — separately reviewed Phase07 handoff', '# Compact block editor menu — accepted and archived Phase07');
replaceOnce('# Independent Astra POST and hard phase:post PASS; approved sync/archive closure only.', '# Independent Astra POST and hard phase:post PASS; closed, separate next-phase handoff required.');
replaceOnce('ACTIVE_CHANGE: compact-block-editor-menu', 'ACTIVE_CHANGE: archive/2026-11-14-compact-block-editor-menu');
replaceOnce('PHASE_STATUS: VERIFICATION', 'PHASE_STATUS: HANDOFF_REQUIRED');
replaceOnce('ARCHIVE_ALLOWED: true', 'ARCHIVE_ALLOWED: false');
replaceOnce('PRE_IMPLEMENTATION_GATE: ' + oldRoot + '/', 'PRE_IMPLEMENTATION_GATE: ' + newRoot + '/');
replaceOnce('POST_IMPLEMENTATION_GATE: ' + oldRoot + '/', 'POST_IMPLEMENTATION_GATE: ' + newRoot + '/');
replaceOnce('- ' + oldRoot + '/**', '- ' + newRoot + '/**');
assert(controlAfter.includes('NEXT_PHASE_ALLOWED: false'));
const taskBefore = readFileSync(oldRoot + '/tasks.md');
const taskAfter = taskBefore.toString('utf8').replace('- [ ] 3.2 ', '- [x] 3.2 ');
assert.notEqual(taskBefore.toString('utf8'), taskAfter);
assert.equal((taskAfter.match(/^- \[x\]/gm) || []).length, 16);
assert.equal((taskAfter.match(/^- \[ \]/gm) || []).length, 0);
writeFileSync(evidence + '/control-before-archive.md', controlBefore);
writeFileSync(evidence + '/control-after-archive.expected.md', controlAfter);
writeFileSync(evidence + '/tasks-after-archive.expected.md', taskAfter);
const immutableFiles = {};
let totalBytes = 0;
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries.sort((a,b) => a.name.localeCompare(b.name))) {
    const file = dir + '/' + entry.name;
    const stat = await lstat(file);
    assert(!stat.isSymbolicLink(), 'Links cannot be archived: ' + file);
    if (entry.isDirectory()) await walk(file);
    else { assert(stat.isFile(), 'Unexpected archive entry: ' + file); totalBytes += stat.size; immutableFiles[file] = null; }
  }
}
await walk(oldRoot);
const files = Object.keys(immutableFiles);
let cursor = 0, complete = 0;
await Promise.all(Array.from({length: 8}, async () => {
  while (cursor < files.length) {
    const file = files[cursor++];
    const digest = createHash('sha256');
    for await (const chunk of createReadStream(file)) digest.update(chunk);
    immutableFiles[file] = digest.digest('hex');
    if (++complete % 5000 === 0) console.log('Archive manifest hashes ' + complete + '/' + files.length);
  }
}));
assert(!Object.hasOwn(immutableFiles, evidence + '/archive-relocation-r12.json'));
const result = {
  status: 'READY_FOR_RELOCATION', createdAt: new Date().toISOString(), oldRoot, newRoot,
  oldAbsolute: path.resolve(oldRoot), newAbsolute: path.resolve(newRoot),
  fileCount: files.length, totalBytes, immutableFiles,
  soleMutableExistingFile: oldRoot + '/tasks.md', tasksBeforeSHA256: sha(taskBefore), tasksAfterSHA256: sha(Buffer.from(taskAfter)),
  controlPath, controlBeforeSHA256: sha(controlBefore), controlAfterSHA256: sha(Buffer.from(controlAfter)),
  mainSpecAfterSHA256: json('spec-sync-r12.json').afterSHA256,
  implementationFreezeSHA256: sha(readFileSync(evidence + '/implementation-freeze-r12.json')),
  nextPhaseAllowed: false, gitCommitCreated: false,
  embeddedPaths: 'Historical evidence is immutable; resolve owned oldRoot prefixes through this relocation map. Historical source-version fingerprints refer to their original snapshots, not to current live sources.',
  approvedVersionAliases: { 'openspec/specs/editor-ui/spec.md@62f55d7d926d06b68db5a9a7f215f9c1f9e61ddad37a3aaa6cfc1cbd689f6aca': newRoot + '/evidence/main-spec-before-sync.md' }
};
writeFileSync(evidence + '/archive-relocation-r12.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({...result, immutableFiles: undefined}));
