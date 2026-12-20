import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
const e='openspec/changes/fix-cem07-coordinate-timeout/evidence/',json=file=>JSON.parse(readFileSync(file,'utf8')),hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex'),scope=json(e+'scope.json'),freeze=json(e+'repair-freeze.json');
for(const[file,entry]of Object.entries(freeze.files)){assert.equal(hash(file),entry.sha256,file);assert.equal(hash(entry.snapshot),entry.sha256,entry.snapshot);}
const prior=json('openspec/changes/archive/2026-11-14-compact-block-editor-menu/evidence/implementation-freeze-r12.json');
for(const[file,entry]of Object.entries(prior.files))if(!scope.tests.includes(file))assert.equal(hash(file),entry.sha256,file);
for(const[file,expected]of Object.entries(json(e+'pre-implementation-gate.json').reviewedArtifacts))assert.equal(hash(file),expected,file);
console.log('Five repaired sources/snapshots,38 prior sources and canonical PRE fingerprints: PASS.');
