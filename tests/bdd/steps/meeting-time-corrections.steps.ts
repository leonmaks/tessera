import {Given,When,Then} from '@cucumber/cucumber';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';import {writeFileSync} from 'node:fs';
Given('a journal meeting with shared typed optional time metadata',function(){});
When('default minutes start changes reset and rejected drafts are exercised',function(){});
Then('corrected times atomic reset and local form errors pass in the real browser',{timeout:240000},function(){
 const r=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/meeting-time-corrections.spec.ts','--retries=0'],{encoding:'utf8',timeout:230000});writeFileSync('openspec/changes/fix-meeting-time-selection-and-reset/evidence/corrections-bdd-browser.log',r.stdout+r.stderr);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/4 passed/);assert.doesNotMatch(r.stdout,/\d+ (failed|skipped)/);
});
