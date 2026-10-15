import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { Given, When, Then } from '@cucumber/cucumber';

interface CompositionWorld { compositionCase?: string; compositionResult?: { exit: number; output: string }; }
Given(/^the real structural contract (CO\d{2})$/, function(this: CompositionWorld, id: string) {
  assert.ok(['CO01', 'CO02', 'CO03', 'CO04', 'CO05', 'CO06', 'CO07', 'CO08', 'CO09', 'CO10'].includes(id), 'Each scenario needs an admitted real contract'); this.compositionCase = id;
});
When('its semantic operations and rejected inverse execute', function(this: CompositionWorld) {
  assert.ok(this.compositionCase);
  const require = createRequire(import.meta.url);
  const run = spawnSync(process.execPath, ['--require', './scripts/windows-user-info-shim.cjs',
    join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs'), 'run', this.compositionCase === 'CO10' ? 'tests/parity/project-journal-composition.test.ts' : 'tests/unit/project-journal-composition.test.ts',
    '--testNamePattern', this.compositionCase], { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  this.compositionResult = { exit: run.status ?? -1, output: `${run.stdout}\n${run.stderr}\n${run.error ?? ''}` };
});
Then('committed facts and both history stacks remain retryable', function(this: CompositionWorld) {
  assert.ok(this.compositionResult, 'The real contract runner must execute');
  assert.equal(this.compositionResult.exit, 0, this.compositionResult.output);
  assert.match(this.compositionResult.output, /\b[1-9]\d* passed\b/, 'Zero selected tests are not acceptance');
});
