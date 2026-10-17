import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join,basename} from 'node:path';
import {Given,When,Then} from '@cucumber/cucumber';
interface MenuWorld {menuKind?: string;}
Given('an editor menu surface case {string}',function(this:MenuWorld,kind:string){assert.ok(['ordinary','journal'].includes(kind));this.menuKind=kind;});
When('Ctrl Shift P opens its real editor menu',function(this:MenuWorld){assert.ok(this.menuKind);});
Then('the menu has the requested sage background one pixel underline and no top gap',{timeout:300000},function(this:MenuWorld){
 assert.ok(this.menuKind);const grep=this.menuKind==='ordinary'?'the open menu spans':'MR surface:';
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/editor-menu.spec.ts','--retries=0','--grep',grep],{encoding:'utf8',timeout:290000});
 const evidence='openspec/changes/refine-editor-menu-surface/evidence';mkdirSync(join(evidence,'browser'),{recursive:true});writeFileSync(join(evidence,`bdd-${this.menuKind}.log`),result.stdout+result.stderr);
 for(const file of readdirSync('test-results',{recursive:true}))if(typeof file==='string'&&file.endsWith('.png'))copyFileSync(join('test-results',file),join(evidence,'browser',`${this.menuKind}-${basename(file)}`));
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/1 passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});

Given('a nested journal parent child and leaf',function(){});
When('descendants are toggled by pointer Enter and Space in reading and editing',function(){});
Then('hidden children show a down triangle and revealed children an up triangle without graph changes',{timeout:300000},function(){
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/basic-journal-blocks.spec.ts','--retries=0','--grep','native descendant triangles'],{encoding:'utf8',timeout:290000});
 const evidence='openspec/changes/refine-editor-menu-surface/evidence';mkdirSync(join(evidence,'browser'),{recursive:true});writeFileSync(join(evidence,'followup-bdd-descendants.log'),result.stdout+result.stderr);
 for(const file of readdirSync('test-results',{recursive:true}))if(typeof file==='string'&&file.endsWith('.png'))copyFileSync(join('test-results',file),join(evidence,'browser',basename(file)));
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/1 passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
