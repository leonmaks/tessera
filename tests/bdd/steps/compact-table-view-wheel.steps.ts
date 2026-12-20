import {Before, Given, Then, When} from '@cucumber/cucumber';
import {mkdtempSync, mkdirSync, readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

let scenario: string;
Before({tags:'@compact-table-view-wheel'}, ({pickle}) => {
 scenario=pickle.name.match(/^TVW\d{2}/)?.[0]??'';
});
function runDesktopScenario() {
 assert(scenario==='TVW01'||scenario==='TVW02');
 mkdirSync('.tmp',{recursive:true});
 const directory=mkdtempSync('.tmp/compact-table-wheel-bdd-');
 const report=directory+'/report.json';
 execFileSync(process.execPath,[
  '--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js',
  'test','--config','playwright.electron.config.ts','tests/desktop/compact-table-view-wheel.spec.ts',
  '--grep',scenario,'--workers=1','--retries=0','--reporter=json','--output='+directory+'/artifacts',
 ],{env:{...process.env,PLAYWRIGHT_JSON_OUTPUT_FILE:report},windowsHide:true,timeout:100000});
 const result:unknown=JSON.parse(readFileSync(report,'utf8'));
 assert(result&&typeof result==='object'&&'stats'in result&&result.stats&&typeof result.stats==='object');
 assert.equal(Reflect.get(result.stats,'expected'),1);
 for(const field of ['skipped','unexpected','flaky'])assert.equal(Reflect.get(result.stats,field),0);
}
Given('a short table in the compact settings workspace',()=>{assert.equal(scenario,'TVW01');});
When('the user wheels from the end of settings to the table and back at a fixed pointer position',()=>{assert.equal(scenario,'TVW01');});
Then('Escape restores the original table position and removes temporary space',{timeout:110000},runDesktopScenario);
Given('table settings are open in the ordinary view with overflow',()=>{assert.equal(scenario,'TVW02');});
When('the user keeps wheeling after the end of the form',()=>{assert.equal(scenario,'TVW02');});
Then('the document does not scroll',{timeout:110000},runDesktopScenario);
