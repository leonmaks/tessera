import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const evidence = dirname(fileURLToPath(import.meta.url));
const read = path => readFileSync(join(evidence, path));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const receipts = {};
const browserRuns = new Map([
 ['ui-views-r2', 55], ['ui-panel-focus-final', 132], ['ui-tables-final', 88], ['editor-final', 108],
 ['desktop-launch', 12], ['perf-sort-focus-final', 1], ['perf-view-focus-final', 1], ['perf-editor-focus-final', 1],
 ['ui-workspace-post-r3', 2],
]);
function identities(suites, parents = []) {
 return suites.flatMap(suite => {
  const titles = suite.title ? [...parents, suite.title] : parents;
  const tests = (suite.specs ?? []).flatMap(spec => spec.tests.map(test => {
   assert.equal(test.status, 'expected', spec.title);
   assert.equal(test.results.length, 1, spec.title);
   assert.equal(test.results[0].status, 'passed', spec.title);
   assert.equal(test.results[0].retry, 0, spec.title);
   return {file: spec.file, title: [...titles, spec.title].join(' › '), project: test.projectName};
  }));
  return [...tests, ...identities(suite.suites ?? [], titles)];
 });
}
for (const [run, expected] of browserRuns) {
 const path = run + '.json', bytes = read(path), report = JSON.parse(bytes);
 for (const key of ['unexpected', 'skipped', 'flaky']) assert.equal(report.stats[key], 0, run + ' ' + key);
 assert.equal(report.stats.expected, expected, run);
 assert.equal(report.errors.length, 0, run);
 const tests = identities(report.suites);
 assert.equal(tests.length, expected, run);
 receipts[path] = {sha256: sha256(bytes), expected, tests};
}
for (const [path, expected] of [
 ['bdd-table-panel-space-final.txt', /12 scenarios \(12 passed\)/],
 ['bdd-table-view-overlay-final.txt', /15 scenarios \(15 passed\)/],
 ['bdd-rich-tables-stage-1-r2.txt', /43 scenarios \(43 passed\)/],
 ['bdd-rich-tables-stage-2-final.txt', /33 scenarios \(33 passed\)/],
 ['verify-focus-final.txt', /Tests\s+1046 passed \(1046\)/],
 ['parity-focus-final.txt', /Tests\s+49 passed \(49\)/],
 ['strict-validation-final.txt', /Totals: 31 passed, 0 failed/],
 ['phase-audit-final.txt', /GATE_STATUS: PASS/],
 ['scope-final.txt', /"status":"PASS".*"inheritedUnchanged":93303/],
]) {
 const bytes = read(path), output = bytes[0] === 255 && bytes[1] === 254 ? bytes.toString('utf16le') : bytes.toString('utf8');
 assert.match(output, expected, path);
 receipts[path] = {sha256: sha256(bytes)};
}
const scope = JSON.parse(read('scope.json')).scope;
const implementation = Object.fromEntries(scope.filter(path => {
 try { readFileSync(path); return true; } catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}).map(path => [path, sha256(readFileSync(path))]));
writeFileSync(join(evidence, 'acceptance-manifest-final.json'), JSON.stringify({receipts, implementation}, null, 2) + '\n');
