import {Before,defineStep,type World} from '@cucumber/cucumber';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const completed=new WeakSet<object>();
Before({tags:'@automatic-save-conflict'},function(this:World){completed.delete(this);});
defineStep(/^ASC: (.*)$/,{timeout:120000},function(this:World,_text:string){
 if(completed.has(this))return;mkdirSync('.tmp',{recursive:true});const report=`.tmp/automatic-save-conflict-${Date.now()}.json`;
 execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run','tests/unit/automatic-save-conflict.test.ts','--maxWorkers=1','--reporter=json',`--outputFile=${report}`],{windowsHide:true,timeout:110000,maxBuffer:16*1024*1024,env:{...process.env,VITEST_MAX_WORKERS:'1'}});
 const result:unknown=JSON.parse(readFileSync(report,'utf8'));assert(result&&typeof result==='object');assert('numPassedTests'in result&&result.numPassedTests===1);assert('numFailedTests'in result&&result.numFailedTests===0);this.attach(report,'text/plain');completed.add(this);
});
