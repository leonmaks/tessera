import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {copyFileSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join,basename} from 'node:path';
import { Given, When, Then } from '@cucumber/cucumber';
interface HeightWorld {heightCase?:string;}
Given('journal height mode case {string}',function(this:HeightWorld,value:string){assert.ok(['automatic','fixed','disclosure','legacy'].includes(value));this.heightCase=value;});
When('the reader exercises its real editor workflow',function(this:HeightWorld){assert.ok(this.heightCase);});
function run(this:HeightWorld) {
 const legacy=this.heightCase==='legacy';
 const args=['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test',legacy?'tests/e2e/basic-journal-blocks.spec.ts':'tests/e2e/journal-height-modes.spec.ts','--retries=0'];
 if(!legacy)args.push('--grep',this.heightCase!);
 const result=spawnSync(process.execPath,args,{encoding:'utf8',timeout:290000});
 const evidence='openspec/changes/grow-journal-blocks-during-input/evidence/modes-v2';
 writeFileSync(join(evidence,`browser-${this.heightCase}.log`),result.stdout+result.stderr);
 mkdirSync(join(evidence,'browser'),{recursive:true});
 for(const file of readdirSync('test-results',{recursive:true}))if(typeof file==='string'&&file.endsWith('.png'))copyFileSync(join('test-results',file),join(evidence,'browser',`${this.heightCase}-${basename(file)}`));
 assert.equal(result.status,0,result.stdout+result.stderr);
 assert.match(result.stdout,legacy?/15 passed/:/\d+ passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
}
for(const step of ['automatic reading is one line and editing fits all text without losing identity','dragging fixes height and double-click restores the remembered height with its stroke','full disclosure restores the preferred mode and leaves the graph unchanged','the existing fifteen browser contracts remain satisfied'])Then(step,{timeout:300000},run);
