import {Given,When,Then} from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
Given('journal and event time controls using the worker semantic boundary',function(){});
When('keyboard input and Ant hour minute choices are exercised',function(){});
Then('first-open loading optional values retry and lossless type switching work in the real browser',{timeout:240000},function(){
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/antd-meeting-time.spec.ts','--retries=0'],{encoding:'utf8',timeout:230000});
 writeFileSync('openspec/changes/add-lazy-antd-meeting-time-picker/evidence/bdd-browser.log',result.stdout+result.stderr);
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/5 passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
