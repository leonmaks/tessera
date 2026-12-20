import assert from 'node:assert/strict';
import { Given, When, Then } from '@cucumber/cucumber';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
interface UpgradeWorld { electronTarget: string; electronActual: string }
Given('the requested Electron upgrade is {string}', function(this: UpgradeWorld, version: string) { this.electronTarget = version; });
When('the installed Electron executable reports its runtime version', { timeout: 30000 }, function(this: UpgradeWorld) {
  const executable: unknown = createRequire(import.meta.url)('electron');
  assert.equal(typeof executable, 'string');
  this.electronActual = execFileSync(executable as string, ['-p', 'process.versions.electron'], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, windowsHide: true, encoding: 'utf8', timeout: 20000 }).trim();
});
Then('its Electron runtime version matches the requested upgrade', function(this: UpgradeWorld) { assert.equal(this.electronActual, this.electronTarget); });
