import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';

const change = 'openspec/changes/fix-block-undo-body-focus';
const path = 'openspec/specs/editor-ui/spec.md';
const original = readFileSync(path);
const frozen = JSON.parse(readFileSync(`${change}/scope-inventory.json`, 'utf8'));
assert.equal(createHash('sha256').update(original).digest('hex'), frozen.original[path]);

const delta = readFileSync(`${change}/specs/editor-ui/spec.md`, 'utf8');
const [, requirement] = delta.split(/^## ADDED Requirements\s*$/m);
const title = '### Requirement: Page undo works from document-body focus';
assert(requirement?.trimStart().startsWith(title));
assert.equal(requirement.match(/^### Requirement:/gm)?.length, 1);
assert(!original.includes(title));

const text = original.toString('utf8');
const newline = text.includes('\r\n') ? '\r\n' : '\n';
const suffix = (text.endsWith(newline) ? newline : newline + newline) + requirement.trim().replace(/\r?\n/g, newline) + newline;
writeFileSync(path, Buffer.concat([original, Buffer.from(suffix)]));
assert(readFileSync(path).subarray(0, original.length).equals(original));
console.log('PASS: existing editor-ui specification preserved and one requirement appended.');
