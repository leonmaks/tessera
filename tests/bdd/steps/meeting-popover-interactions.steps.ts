import {Given,When,Then} from '@cucumber/cucumber';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';import {writeFileSync} from 'node:fs';
Given('a journal meeting with optional times and a reusable time window',function(){});
When('its padding close duration and cached hours are exercised',function(){});
Then('the stable window and retained unsaved drafts pass in the real browser',{timeout:240000},function(){
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/meeting-popover-interactions.spec.ts','--retries=0'],{encoding:'utf8',timeout:230000});writeFileSync('openspec/changes/fix-meeting-time-selection-and-reset/evidence/meeting-popover-interactions-bdd-browser.log',result.stdout+result.stderr);assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/4 passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
