import {Given,When,Then} from '@cucumber/cucumber';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';import {writeFileSync} from 'node:fs';
Given('a journal meeting with typed optional metadata and children',function(){});
When('its time window is moved and compact range choices are edited',function(){});
Then('duration provenance overnight persistence and unchanged graph boundaries pass in the real browser',{timeout:240000},function(){
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/meeting-time-range.spec.ts','--retries=0'],{encoding:'utf8',timeout:230000});writeFileSync('openspec/changes/fix-meeting-time-selection-and-reset/evidence/meeting-time-range-bdd-browser.log',result.stdout+result.stderr);assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/5 passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
