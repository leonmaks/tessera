import {Given,When,Then} from '@cucumber/cucumber';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
Given('the journal outline contains notes with children',function(){});
When('the operator moves the caret, toggles parents and uses both bullet buttons',function(){});
Then('only the selected ancestry lights up, the menu edits metadata and the solo tab saves back to its ISO day',{timeout:240000},function(){
  const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/journal-outline-tabs.spec.ts','--retries=0'],{encoding:'utf8'});
  assert.equal(result.status,0,result.stdout+result.stderr);
  assert.match(result.stdout,/[1-9]\d* passed/);
});

Given('days and single-block editors are open in the journal',function(){});
When('the default entry is loaded in a new renderer',function(){});
Then('open journal tabs restore in order with the previous active tab without changing the graph',{timeout:240000},function(){
  const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/journal-outline-tabs.spec.ts','--retries=0','--grep','restart restores ordered'],{encoding:'utf8'});
  assert.equal(result.status,0,result.stdout+result.stderr);
  assert.match(result.stdout,/1 passed/);
});

Given('expanded journal blocks at multiple depths',function(){});
When('the pointer moves onto their bullets',function(){});
Then('the dot grows from 6 to 7.2 CSS pixels in a 14 CSS pixel halo and remains aligned to the neutral guide',{timeout:240000},function(){
  const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/journal-outline-tabs.spec.ts','--retries=0','--grep','bullet geometry matches'],{encoding:'utf8'});
  assert.equal(result.status,0,result.stdout+result.stderr);
  assert.match(result.stdout,/1 passed/);
});
