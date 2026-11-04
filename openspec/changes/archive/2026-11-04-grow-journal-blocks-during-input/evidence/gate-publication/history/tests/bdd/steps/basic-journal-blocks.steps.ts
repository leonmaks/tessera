import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Given, When, Then } from '@cucumber/cucumber';
import { toggleBasicBlockHeight, type BasicBlockState } from '../../../apps/web/src/basic-block-presentation.js';
interface BasicWorld { basicState?: BasicBlockState; basicBrowser?: boolean; }
Given('a basic journal block with a chosen height of {int} pixels', function(this: BasicWorld, height: number) { this.basicState = { mode: 'fixed', height }; });
When('its sizing mode toggles twice', function(this: BasicWorld) { assert.ok(this.basicState); for (let i=0; i<2; i++) this.basicState=toggleBasicBlockHeight(this.basicState); });
Then('its original view and chosen height remain unchanged', function(this: BasicWorld) { assert.deepEqual(this.basicState, { mode: 'fixed', height: 173 }); });
Given('journal 2026-10-14 with short, long and multiline rich blocks', function(this: BasicWorld) { this.basicBrowser=true; });
When('its content, descendants, lower edges and editing are used', function(this: BasicWorld) { assert.equal(this.basicBrowser,true); });
Then('the browser verifies shared identity, safe saving and independent views', {timeout: 300000}, function() {
  const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/basic-journal-blocks.spec.ts','--retries=0'],{encoding:'utf8',timeout:290000});
  assert.equal(result.status,0,result.stdout+result.stderr);
  assert.match(result.stdout,/\d+ passed/); assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
