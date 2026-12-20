import {Before,defineStep,type World} from '@cucumber/cucumber';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const executed=new WeakSet<object>();
Before({tags:'@large-table-performance'},function(this:World){executed.delete(this);});
defineStep(/^LTP: (.*)$/,{timeout:180000},function(this:World,_text:string){
 if(executed.has(this))return;mkdirSync('.tmp',{recursive:true});const directory=mkdtempSync('.tmp/large-table-bdd-'),report=`${directory}/report.json`;
 execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/rich-block-tables.spec.ts','--grep','performance fixed','--retries=0',`--output=${directory}/artifacts`,'--reporter=json'],{windowsHide:true,timeout:170000,maxBuffer:16*1024*1024,env:{...process.env,PLAYWRIGHT_JSON_OUTPUT_FILE:report}});
 const result:unknown=JSON.parse(readFileSync(report,'utf8'));assert(result&&typeof result==='object'&&'stats'in result&&result.stats&&typeof result.stats==='object');const stats=result.stats;
 assert('expected'in stats&&stats.expected===1);assert('unexpected'in stats&&stats.unexpected===0);assert('skipped'in stats&&stats.skipped===0);assert('flaky'in stats&&stats.flaky===0);this.attach(directory,'text/plain');executed.add(this);
});

defineStep(/^LTA: (.*)$/,{timeout:120000},function(this:World,_text:string){
 if(executed.has(this))return;mkdirSync('.tmp',{recursive:true});const report=`.tmp/native-table-mount-${Date.now()}.json`;
 execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run','tests/unit/rich-table-draft-performance.test.ts','--maxWorkers=1','--reporter=json',`--outputFile=${report}`],{windowsHide:true,timeout:110000,maxBuffer:16*1024*1024,env:{...process.env,VITEST_MAX_WORKERS:'1'}});
 const result:unknown=JSON.parse(readFileSync(report,'utf8'));assert(result&&typeof result==='object');assert('numPassedTests'in result&&result.numPassedTests===5);assert('numFailedTests'in result&&result.numFailedTests===0);this.attach(report,'text/plain');executed.add(this);
});
