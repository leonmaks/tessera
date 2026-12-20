import fs from 'node:fs';
import assert from 'node:assert/strict';
const root = 'openspec/changes/fix-table-sort-paint-budget/evidence';
const fixture = JSON.parse(fs.readFileSync(root + '/bdd-compat-launch-fixture.json', 'utf8'));
assert.equal(fixture.regex, '^(RES01-01|RES04-01|RTY07|RVN07)\\b');
assert.equal(fixture.names.length, 5);
assert.equal(new Set(fixture.names).size, 5);
const [mode, ...args] = process.argv.slice(2);
if (mode === 'argv') {
  assert.deepEqual(args, [fixture.regex], 'Regex must reach the actual native child as one exact argument');
  console.log(JSON.stringify({status: 'PASS', qualificationOnly: true, exactArgv: args}));
} else {
  assert.equal(mode, 'dry-run');
  assert.equal(args.length, 1);
  const report = JSON.parse(fs.readFileSync(args[0], 'utf8'));
  assert(Array.isArray(report));
  const scenarios = report.flatMap(feature => feature.elements ?? []).filter(element => element.type === 'scenario');
  assert.deepEqual(scenarios.map(scenario => scenario.name).sort(), [...fixture.names].sort());
  for (const scenario of scenarios) {
    assert(scenario.steps?.length > 0);
    for (const entry of [...scenario.steps, ...scenario.before ?? [], ...scenario.after ?? []]) {
      assert.equal(entry.result?.status, 'skipped', 'Dry-run must not claim executed acceptance');
    }
  }
  console.log(JSON.stringify({status: 'PASS', qualificationOnly: true, selected: scenarios.length,
    allStepsUnexecuted: true, names: scenarios.map(scenario => scenario.name)}));
}
