import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';

const change = 'openspec/changes/persist-page-undo-history';
const frozen = JSON.parse(readFileSync(change + '/scope-inventory.json', 'utf8'));
const editorHeading = '### Requirement: Local editor provides usable page and tree controls';
const nextHeading = '### Requirement: Failed saves remain visible and recoverable';
const compositionHeading = '### Requirement: Committed editor history survives reopening a local graph';
const scope = [
  {capability:'editor-ui', section:'MODIFIED', heading:editorHeading, next:nextHeading},
  {capability:'outliner-composition', section:'ADDED', heading:compositionHeading},
];
const edits = scope.map(({capability, section, heading, next}) => {
  const path = 'openspec/specs/' + capability + '/spec.md';
  const bytes = readFileSync(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), frozen.original[path]);
  const original = bytes.toString('utf8');
  const newline = original.includes('\r\n') ? '\r\n' : '\n';
  const delta = readFileSync(change + '/specs/' + capability + '/spec.md', 'utf8');
  const marker = '## ' + section + ' Requirements';
  assert(delta.startsWith(marker));
  const body = delta.slice(marker.length).trim().replace(/\r?\n/g, newline);
  assert(body.startsWith(heading));
  assert.equal(body.match(/^### Requirement:/gm)?.length, 1);
  if (!next) {
    assert(!original.includes(heading));
    return {path, content:original + (original.endsWith(newline) ? newline : newline + newline) + body + newline};
  }
  const from = original.indexOf(heading), to = original.indexOf(next, from);
  assert(from >= 0 && to > from);
  assert.equal(original.indexOf(heading, from + 1), -1);
  return {path, content:original.slice(0, from) + body + newline + newline + original.slice(to)};
});
for (const {path, content} of edits) writeFileSync(path, content);
console.log('PASS: replaced the editor controls requirement and appended the durable outliner history requirement.');
