import {Given,When,Then} from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
Given('journal blocks with rich text and nested children',function(){});
When('a block changes type and optional time or dates are saved',function(){});
Then('summaries popovers validation and reload preserve all content and hidden attributes',{timeout:300000},function(){
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/journal-block-types.spec.ts','--retries=0'],{encoding:'utf8',timeout:290000});
 writeFileSync('openspec/changes/add-journal-block-types/evidence/bdd-browser.log',result.stdout+result.stderr);
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
