import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { Given, When, Then } from '@cucumber/cucumber';

interface DomainWorld { domainCase?: string; domainResult?: { exit: number; output: string }; }
Given(/^the pure domain contract (PD\d{2})$/, function(this: DomainWorld, id: string) {
  assert.ok(Array.from({ length: 12 }, (_, i) => `PD${(i + 1).toString().padStart(2, '0')}`).includes(id)); this.domainCase = id;
});
When('its validated semantic planning and composition checks execute', function(this: DomainWorld) {
  assert.ok(this.domainCase); const require = createRequire(import.meta.url);
  const run = spawnSync(process.execPath, ['--require', './scripts/windows-user-info-shim.cjs', join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs'),
    'run', 'tests/unit/project-journal-domain.test.ts', '--testNamePattern', this.domainCase], { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  this.domainResult = { exit: run.status ?? -1, output: `${run.stdout}\n${run.stderr}\n${run.error ?? ''}` };
});
Then('its domain assertions pass without skipping behavior', function(this: DomainWorld) {
  assert.ok(this.domainResult); assert.equal(this.domainResult.exit, 0, this.domainResult.output);
  assert.match(this.domainResult.output, /\b[1-9]\d* passed\b/, 'Zero selected tests are not acceptance');
});
