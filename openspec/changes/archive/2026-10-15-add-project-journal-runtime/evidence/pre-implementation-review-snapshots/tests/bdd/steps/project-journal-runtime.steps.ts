import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { Given, When, Then } from '@cucumber/cucumber';
interface RuntimeWorld { runtimeCase?: string; runtimeResult?: { exit: number; output: string }; }
const unitFiles = ['workspace-identity-runtime', 'project-journal-runtime', 'project-journal-atomicity', 'project-journal-query', 'workspace-protocol', 'workspace-client-context', 'capture-intent-codec', 'browser-graph-adapter'];
Given(/^the runtime contract (PR\d{2})$/, function(this: RuntimeWorld, id: string) {
  assert.ok(Array.from({ length: 13 }, (_, i) => `PR${String(i + 1).padStart(2, '0')}`).includes(id)); this.runtimeCase = id;
});
When('its real authoritative checks execute', { timeout: 65000 }, function(this: RuntimeWorld) {
  assert.ok(this.runtimeCase); const require = createRequire(import.meta.url);
  const result = spawnSync(process.execPath, ['--require', './scripts/windows-user-info-shim.cjs', join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs'), 'run',
    ...unitFiles.map(name => `tests/unit/${name}.test.ts`), '--testNamePattern', this.runtimeCase], { encoding: 'utf8', windowsHide: true, timeout: 60000, env: { ...process.env, VITEST_MAX_WORKERS: '4' } });
  this.runtimeResult = { exit: result.status ?? -1, output: `${result.stdout}\n${result.stderr}\n${result.error ?? ''}` };
});
Then('all selected runtime assertions pass', function(this: RuntimeWorld) {
  assert.ok(this.runtimeResult); assert.equal(this.runtimeResult.exit, 0, this.runtimeResult.output);
  assert.match(this.runtimeResult.output, /\b[1-9]\d* passed\b/, 'Zero selected tests are not acceptance');
});
