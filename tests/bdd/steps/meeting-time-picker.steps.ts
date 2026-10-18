import {Given,When,Then} from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
Given('first-party journal and event time controls using the semantic worker',function(){});
When('keyboard input hour minute lists and independent clearing are exercised',function(){});
Then('lazy loading retry geometry keyboard navigation and lossless metadata all work in the real browser',{timeout:240000},function(){
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/meeting-time-picker.spec.ts','--retries=0'],{encoding:'utf8',timeout:230000});
 writeFileSync('openspec/changes/fix-meeting-time-selection-and-reset/evidence/meeting-time-picker-bdd-browser.log',result.stdout+result.stderr);
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/6 passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
