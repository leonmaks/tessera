import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join,basename} from 'node:path';
import {Given,When,Then} from '@cucumber/cucumber';
Given('a block with persisted creation and modification history',function(){});
When('metadata is read after replay failure and reopening',function(){});
Given('short long multiline and nested journal blocks',function(){});
When('their text is read edited resized and descendants toggled',function(){});
function execute(kind:'metadata'|'footer') {
 const args=kind==='metadata'?['./node_modules/vitest/vitest.mjs','run','tests/unit/block-control-panel.test.tsx']:['./node_modules/@playwright/test/cli.js','test','tests/e2e/basic-journal-blocks.spec.ts','--retries=0','--grep','block control panel'];
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs',...args],{encoding:'utf8',timeout:290000});
 const evidence='openspec/changes/add-block-control-panel/evidence';mkdirSync(join(evidence,'browser'),{recursive:true});writeFileSync(join(evidence,`bdd-${kind}.log`),result.stdout+result.stderr);
 if(kind==='footer')for(const file of readdirSync('test-results',{recursive:true}))if(typeof file==='string'&&file.endsWith('.png'))copyFileSync(join('test-results',file),join(evidence,'browser',basename(file)));
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,kind==='footer'?/1 passed/:/[1-9]\d* passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
}
Then('its timestamps remain authoritative without new graph writes',{timeout:300000},function(){execute('metadata');});
Then('a twenty pixel footer holds the left triangle and right timestamp labels',{timeout:300000},function(){execute('footer');});
