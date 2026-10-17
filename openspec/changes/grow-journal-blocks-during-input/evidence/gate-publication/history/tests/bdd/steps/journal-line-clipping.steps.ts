import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Given, When, Then } from '@cucumber/cucumber';
Given('basic journal blocks with hierarchy and multiline rich text',function(){});
When('the user crosses a text-line midpoint while resizing',function(){});
Then('the browser preserves one last text line with its marker and stable delayed resize styling',{timeout:300000},function(){
 const run=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/basic-journal-blocks.spec.ts','--retries=0'],{encoding:'utf8',timeout:290000});
 assert.equal(run.status,0,run.stdout+run.stderr);assert.match(run.stdout,/15 passed/);assert.doesNotMatch(run.stdout,/\d+ (failed|skipped)/);
});
