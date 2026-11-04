import {Given,When,Then} from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
function recordBrowserRun(name:string,output:string){
 const directory=process.env.TESSERA_SHORTCUT_EVIDENCE_DIR??'.tmp/keyboard-shortcuts-bdd';
 mkdirSync(directory,{recursive:true});writeFileSync(join(directory,name),output);
}
Given('the existing shell and a journal draft',function(){});
When('shortcut help is opened filtered dragged and closed',function(){});
Then('all five real shortcut reference browser scenarios pass',{timeout:300000},function(){
 const r=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/keyboard-shortcuts.spec.ts','--workers=1','--retries=0'],{encoding:'utf8',timeout:290000});
 recordBrowserRun('bdd-browser.log',r.stdout+r.stderr);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/5 passed/);assert.doesNotMatch(r.stdout,/^\s*\d+ (?:failed|skipped)(?:\s|$)/m);
});
Given('the Settings revision fixture uses a canonical journal day with a saved note',function(){});
When('the journal date format changes and the day is revisited and reloaded',function(){});
Then('the real Settings browser scenarios preserve revision and persisted presentation',{timeout:300000},function(){
 const r=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/settings.spec.ts','--workers=1','--retries=0'],{encoding:'utf8',timeout:290000});
 recordBrowserRun('bdd-settings.log',r.stdout+r.stderr);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/3 passed/);assert.doesNotMatch(r.stdout,/^\s*\d+ (?:failed|skipped)(?:\s|$)/m);
});
