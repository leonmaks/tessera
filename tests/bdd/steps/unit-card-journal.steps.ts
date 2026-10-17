import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Given, When, Then } from '@cucumber/cucumber';
interface UnitCardWorld { unitCardJournal?: boolean; }
Given('the journal has parent and leaf blocks and an ordinary page exists', function(this: UnitCardWorld) { this.unitCardJournal = true; });
When('the native hierarchy controls are used in reading and editing', function(this: UnitCardWorld) { assert.equal(this.unitCardJournal, true); });
Then('the journal has no choose-block mechanism and ordinary page selection remains available', { timeout: 300000 }, function() {
  const result = spawnSync(process.execPath, ['--require', './scripts/windows-user-info-shim.cjs', './node_modules/@playwright/test/cli.js', 'test', 'tests/e2e/basic-journal-blocks.spec.ts', '--retries=0'], { encoding: 'utf8', timeout: 290000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /\d+ passed/); assert.doesNotMatch(result.stdout, /\d+ (failed|skipped)/);
});
