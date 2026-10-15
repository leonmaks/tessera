import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
const evidence = 'openspec/changes/add-project-journal-domain/evidence/';
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const verify = map => { for (const [path, expected] of Object.entries(map)) assert.equal(hash(path), expected, path); return Object.keys(map).length; };
const composition = verify(json(evidence + 'composition-preservation.json'));
const archivedPost = verify(Object.fromEntries(Object.entries(json('openspec/changes/archive/2026-10-14-add-project-journal-composition/evidence/post-implementation-gate.json').reviewedArtifacts).map(([path, expected]) => [path.replace('openspec/changes/add-project-journal-composition/', 'openspec/changes/archive/2026-10-14-add-project-journal-composition/'), expected])));
const runtimeSources = verify(Object.fromEntries(Object.values(json('openspec/changes/add-project-journal-runtime/tdd/deferred-admission/preserved-sources.json')).map(x => [x.destination, x.sha256])));
const priorPost = json(evidence + 'post-initial-fail.json');
assert.equal(priorPost.gateStatus, 'FAIL');
assert.equal(hash(evidence + 'post-initial-fail.json'), hash(evidence + 'post-implementation-gate.json'));
assert.equal(hash(evidence + 'post-initial-fail-review.md'), hash(evidence + 'post-review.md'));
assert.equal(hash(evidence + 'source-before-namespace.ts'), hash('packages/domain/src/project-journals.ts'));
assert.equal(hash(evidence + 'pre-before-namespace.json'), hash(evidence + 'pre-implementation-gate.json'));
const historicalPostSnapshots = verify(Object.fromEntries(Object.entries(priorPost.reviewedArtifacts).filter(([path]) => path.startsWith(evidence + 'post-review-snapshots/'))));
const historicalPreSnapshots = verify(Object.fromEntries(Object.entries(json(evidence + 'pre-before-namespace.json').reviewedArtifacts).filter(([path]) => path.includes('/pre-review-snapshots/') || path.includes('/boundary-pre-snapshots/'))));
const preservedHistoricalEvidence = verify(Object.fromEntries(Object.entries(priorPost.reviewedArtifacts).filter(([path]) => path.startsWith(evidence) && !path.includes('-snapshots/') && path !== evidence + 'pre-implementation-gate.json')));
const testBodies = text => {
  const source = ts.createSourceFile('review.ts', text, ts.ScriptTarget.Latest, true);
  const printer = ts.createPrinter(); const found = new Map();
  for (const statement of source.statements) if (ts.isExpressionStatement(statement) && ts.isCallExpression(statement.expression)) {
    const call = statement.expression;
    if (call.expression.getText(source) === 'it' && ts.isStringLiteral(call.arguments[0])) found.set(call.arguments[0].text, printer.printNode(ts.EmitHint.Unspecified, call.arguments[1], source));
  }
  return found;
};
const contracts = [];
for (const [kind, path, count] of [['unit','tests/unit/project-journal-domain.test.ts',15], ['property','tests/property/project-journal-invariants.test.ts',2]]) {
  const before = testBodies(readFileSync(evidence + kind + '-before-namespace.test.ts', 'utf8'));
  const now = testBodies(readFileSync(path, 'utf8'));
  assert.equal(before.size, count);
  for (const [name, body] of before) assert.equal(now.get(name), body, name);
  contracts.push({path, originalContracts: before.size, currentContracts: now.size, originalAstBodiesUnchanged: true});
}
const oldParity = readFileSync(evidence + 'parity-before-namespace.test.ts','utf8');
const parity = readFileSync('tests/parity/project-journal-identity.test.ts','utf8');
const insertion = ", titles: { equal: (left: string, right: string) => left.localeCompare(right, undefined, { sensitivity: 'accent' }) === 0 }";
assert.equal(parity.split(insertion).length, 2);
assert.equal(parity.replace(insertion,''), oldParity);
for (const path of ['tests/fixtures/parity/project-journal-identity/native_oracle.cljs','tests/fixtures/parity/project-journal-identity/fixture.json','tests/parity/properties-classes.test.ts','tests/parity/tasks-journals.test.ts','tests/bdd/features/project-journal-domain.feature','tests/bdd/steps/project-journal-domain.steps.ts','packages/graph-worker/src/portable-page-runtime.ts']) assert.equal(hash(path), priorPost.reviewedArtifacts[path],path);
assert.equal(hash(evidence + 'unit-before-namespace.test.ts'), priorPost.reviewedArtifacts['tests/unit/project-journal-domain.test.ts']);
assert.equal(hash(evidence + 'property-before-namespace.test.ts'), priorPost.reviewedArtifacts['tests/property/project-journal-invariants.test.ts']);
assert.equal(hash(evidence + 'parity-before-namespace.test.ts'), priorPost.reviewedArtifacts['tests/parity/project-journal-identity.test.ts']);
const head = execFileSync('git',['-c','core.fsmonitor=false','rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(head, 'ff007f57ceb98d8781077014dafb220474541412');
const baseline = json('upstream/baseline.json');
assert.equal(baseline.commit,'be800f171172c259d4dd942346e4d247a0783738');
const result = {status:'PASS', composition, archivedPost, runtimeSources, historicalPostSnapshots, historicalPreSnapshots, preservedHistoricalEvidence, contracts, parity:'byte-identical after removal of exactly one injected context port', fixturesAndLegacyComparator:'unchanged', sourceBeforeRepair:'byte-identical', initialPostFailure:'byte-preserved', previousPre:'byte-preserved before replacement', head, upstream:baseline.commit};
writeFileSync(evidence + 'namespace-pre-review-snapshots/independent-preservation.json', JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
