import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Given, When, Then } from '@cucumber/cucumber';
Given('journal blocks with short wrapped and multiline content and a chosen height', function() {});
When('the reader resizes edits leaves returns and double-clicks the bottom edge', function() {});
Then('browser checks preserve height rounded hover text-end disclosure and graph identity', { timeout: 300000 }, function() {
  const result = spawnSync(process.execPath, ['--require', './scripts/windows-user-info-shim.cjs', './node_modules/@playwright/test/cli.js', 'test', 'tests/e2e/basic-journal-blocks.spec.ts', '--retries=0'], { encoding: 'utf8', timeout: 290000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /\d+ passed/); assert.doesNotMatch(result.stdout, /\d+ (failed|skipped)/);
});
