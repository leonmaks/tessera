import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const r = 'openspec/changes/retain-rich-section-view-on-edit', e = r + '/evidence';
const main = 'openspec/specs/editor-ui/spec.md', delta = r + '/specs/editor-ui/spec.md';
const read = p => readFileSync(p, 'utf8');
const hash = x => createHash('sha256').update(x).digest('hex');
const text = read(main), d = read(delta), header = '## MODIFIED Requirements\n\n';
if (!d.startsWith(header) || /^## (ADDED|REMOVED|RENAMED)/m.test(d)) throw Error('Unexpected delta');
const blocks = s => new Map([...s.matchAll(/^### Requirement: ([^\r\n]+)\r?\n[\s\S]*?(?=^### Requirement: |$(?![\s\S]))/gm)]
  .map(m => [m[1], { text: m[0], start: m.index }]));
const baseline = JSON.parse(read(e+'/baseline.json')); if(hash(text)!==baseline.mainSha256) throw Error('Main spec diverged from baseline');
const modified = blocks(d.slice(header.length)), before = blocks(text);
const names = ['Rich section disclosure is a local presentation action','Rich section icons and text share one disclosure gutter'];
if (modified.size !== 2 || before.size !== 136 || names.some(n => !modified.has(n) || !before.has(n))) throw Error('Unexpected requirements');
let output = text;
for (const n of names.toSorted((a,b) => before.get(b).start - before.get(a).start)) {
  const { text: original, start } = before.get(n);
  output = output.slice(0,start) + modified.get(n).text.trimEnd() + original.slice(original.trimEnd().length) + output.slice(start+original.length);
}
const after = blocks(output);
if (after.size !== before.size || output.slice(0, text.indexOf('### Requirement: ')) !== text.slice(0, text.indexOf('### Requirement: '))) throw Error('Main preamble or requirement count changed');
for (const [n,b] of before) {
  const actual = after.get(n)?.text;
  if (modified.has(n) ? actual?.trimEnd() !== modified.get(n).text.trimEnd() : actual !== b.text) throw Error('Unexpected requirement bytes: ' + n);
}
const result = { status: 'PREPARED', main, delta, modified: names, totalRequirements: after.size,
  unrelatedRequirementsPreserved: before.size - names.length, beforeSha256: hash(text), afterSha256: hash(output) };
if (process.argv.includes('--apply')) {
  const preview = JSON.parse(read(e+'/sync-preview.json'));
  if (JSON.stringify(preview) !== JSON.stringify(result)) throw Error('Reviewed sync preview changed');
  writeFileSync(main, output);
  result.status = 'SYNCED';
  writeFileSync(e+'/sync-result.json', JSON.stringify(result,null,2)+'\n', { flag: 'wx' });
} else writeFileSync(e+'/sync-preview.json', JSON.stringify(result,null,2)+'\n', { flag: 'wx' });
console.log(JSON.stringify(result));
