import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join,basename} from 'node:path';
import {Given,When,Then} from '@cucumber/cucumber';
Given('three journal parent levels and a leaf with level guides',function(){});
When('descendants are toggled read edited resized and zoomed',function(){});
Then('each footer triangle is centered on its descendant guide without graph changes',{timeout:300000},function(){
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/basic-journal-blocks.spec.ts','--grep','descendant triangle center','--retries=0'],{encoding:'utf8',timeout:290000});
 const evidence='openspec/changes/align-descendant-marker-with-guide/evidence';mkdirSync(join(evidence,'browser'),{recursive:true});writeFileSync(join(evidence,'bdd-browser.log'),result.stdout+result.stderr);
 for(const file of readdirSync('test-results',{recursive:true}))if(typeof file==='string'&&file.endsWith('.png'))copyFileSync(join('test-results',file),join(evidence,'browser',basename(file)));
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/1 passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
Given('parent and leaf journal blocks with creation and modification dates',function(){});
When('footers are read edited resized and descendants are toggled',function(){});
Then('triangle fill and eight pixel metadata match the journal breadcrumb without presentation mutations',{timeout:300000},function(){
 const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/basic-journal-blocks.spec.ts','--grep','block control panel stays','--retries=0'],{encoding:'utf8',timeout:290000});
 const evidence='openspec/changes/align-descendant-marker-with-guide/evidence';mkdirSync(join(evidence,'readability-browser'),{recursive:true});writeFileSync(join(evidence,'readability-bdd-browser.log'),result.stdout+result.stderr);
 for(const file of readdirSync('test-results',{recursive:true}))if(typeof file==='string'&&file.endsWith('.png'))copyFileSync(join('test-results',file),join(evidence,'readability-browser',basename(file)));
 assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/1 passed/);assert.doesNotMatch(result.stdout,/\d+ (failed|skipped)/);
});
