import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const evidence = dirname(fileURLToPath(import.meta.url));
const target = 'openspec/specs/editor-ui/spec.md';
const requirements = text => {
 const entries = Array.from(text.matchAll(/^### Requirement: (.+)\r?$/gm));
 return new Map(entries.map(({1: name, index}, i) => [
  name, text.slice(index, entries[i + 1]?.index ?? text.length).trim().replace(/\r\n/g, '\n'),
 ]));
};
const before = readFileSync(join(evidence, 'handoff-snapshots', target), 'utf8');
const currentSpec = readFileSync(target, 'utf8');
const delta = readFileSync(join(evidence, '../specs/editor-ui/spec.md'), 'utf8');
const baseline = requirements(before);
const expected = new Map(baseline);
const sections = Array.from(delta.matchAll(/^## (ADDED|MODIFIED|REMOVED) Requirements\r?$/gm));
assert.equal(sections.length, 3);
for (const [i, section] of sections.entries()) {
 const action = section[1], body = delta.slice(section.index, sections[i + 1]?.index ?? delta.length);
 for (const [name, content] of requirements(body)) {
  if (action === 'REMOVED') {
   assert(baseline.has(name), name);
   expected.delete(name);
  } else {
   assert.equal(baseline.has(name), action === 'MODIFIED', name);
   expected.set(name, content);
  }
 }
}
assert.equal(expected.size, baseline.size + 1);
let after = currentSpec;
if (process.argv.includes('--apply')) {
 assert.equal(currentSpec, before, 'Main specification drifted since handoff');
 const entries = Array.from(before.matchAll(/^### Requirement: (.+)\r?$/gm));
 const newline = before.includes('\r\n') ? '\r\n' : '\n';
 const chunks = [before.slice(0, entries[0].index)];
 for (const [i, entry] of entries.entries()) {
  const name = entry[1], original = before.slice(entry.index, entries[i + 1]?.index ?? before.length);
  const replacement = expected.get(name);
  if (!replacement) continue;
  chunks.push(replacement === baseline.get(name) ? original : replacement.replace(/\r?\n/g, newline) + newline + newline);
 }
 const added = Array.from(expected).filter(([name]) => !baseline.has(name));
 after = chunks.join('').trimEnd() + newline + newline + added.map(([, value]) => value.replace(/\r?\n/g, newline)).join(newline + newline) + newline;
}
const current = requirements(after);
assert.equal(current.size, expected.size);
for (const [name, value] of expected) assert.equal(current.get(name), value, name);
assert.equal(before.split(/^### Requirement: /m, 1)[0], after.split(/^### Requirement: /m, 1)[0]);
assert.doesNotMatch(after, /^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements/m);
if (process.argv.includes('--apply')) writeFileSync(target, after);
console.log(JSON.stringify({status: 'PASS', capability: 'editor-ui', requirements: current.size}));
