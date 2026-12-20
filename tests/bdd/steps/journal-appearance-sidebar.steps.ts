import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join,basename} from 'node:path';
import {Given,When,Then} from '@cucumber/cucumber';
interface AppearanceWorld{appearanceCase?:string;}
Given('the journal appearance workflow {string}',function(this:AppearanceWorld,value:string){assert.ok(['appearance','typography','navigation','journal text','journal spacing'].includes(value));this.appearanceCase=value;});
When('its real browser gestures are exercised',function(this:AppearanceWorld){assert.ok(this.appearanceCase);});
function run(this:AppearanceWorld){
 assert.ok(this.appearanceCase);const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/journal-appearance-sidebar.spec.ts','--retries=0','--grep',`${this.appearanceCase}:`],{encoding:'utf8',timeout:290000});
 const evidence='.tmp/bdd/journal-appearance-sidebar';mkdirSync(join(evidence,'browser'),{recursive:true});writeFileSync(join(evidence,`bdd-${this.appearanceCase}.log`),result.stdout+result.stderr);
 for(const file of readdirSync('test-results',{recursive:true}))if(typeof file==='string'&&file.endsWith('.png'))copyFileSync(join('test-results',file),join(evidence,'browser',`${this.appearanceCase}-${basename(file)}`));
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/\d+ passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
}
for(const step of ['block typography neutral hover and delayed accents match the selected design','Cyrillic normal and italic text use locally bundled Inter','double-click keyboard sections zoom reload and overlay preserve navigator contracts','notes meetings and tasks use Inter 16px with 24px lines in reading and editing','neighboring one-line rows start 31px apart and keep their line height and indentation'])Then(step,{timeout:300000},run);
