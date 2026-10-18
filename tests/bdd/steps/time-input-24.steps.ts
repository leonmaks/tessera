import {Given,When,Then} from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
Given('an en-US browser with journal blocks and meeting events',function(){});
When('times are entered in the journal popover and event card',function(){});
Then('all time controls and summaries use HH24 and invalid drafts never mutate saved values',{timeout:180000},function(){
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/time-input-24.spec.ts','--retries=0'],{encoding:'utf8',timeout:170000});
 writeFileSync('openspec/changes/fix-meeting-time-selection-and-reset/evidence/time-input-24-bdd-browser.log',result.stdout+result.stderr);
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/2 passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
