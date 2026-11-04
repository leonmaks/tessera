import {Given,When,Then} from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
Given('the existing shell and a journal draft',function(){});
When('shortcut help is opened filtered dragged and closed',function(){});
Then('all five real shortcut reference browser scenarios pass',{timeout:300000},function(){
 const r=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/keyboard-shortcuts.spec.ts','--workers=1','--retries=0'],{encoding:'utf8',timeout:290000});
 writeFileSync('openspec/changes/add-keyboard-shortcuts-dialog/evidence/bdd-browser.log',r.stdout+r.stderr);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/5 passed/);assert.doesNotMatch(r.stdout,/^\s*\d+ (?:failed|skipped)(?:\s|$)/m);
});
