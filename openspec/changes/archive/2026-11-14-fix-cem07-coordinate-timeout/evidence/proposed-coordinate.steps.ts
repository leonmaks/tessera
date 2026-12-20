import {Before,defineStep,type World} from '@cucumber/cucumber';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {z} from 'zod';
const complete=new WeakSet<object>();
Before({tags:'@table-view-coordinate-options'},function(this:World){complete.delete(this);});
defineStep(/^TVCO: (.*)$/,{timeout:120000},function(this:World,_text:string){
 if(complete.has(this))return;mkdirSync('.tmp',{recursive:true});const report=`.tmp/table-view-coordinate-options-${Date.now()}.json`;
 execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run','tests/unit/table-view-coordinate-options.test.ts','--maxWorkers=1','--reporter=json',`--outputFile=${report}`],{windowsHide:true,timeout:110000,maxBuffer:16*1024*1024,env:{...process.env,VITEST_MAX_WORKERS:'1'}});
 const result=z.object({numPassedTests:z.literal(2),numFailedTests:z.literal(0),numPendingTests:z.literal(0),testResults:z.array(z.object({assertionResults:z.array(z.object({fullName:z.string(),status:z.literal('passed')}))})).length(1)}).parse(JSON.parse(readFileSync(report,'utf8')));
 assert.deepEqual(result.testResults[0]!.assertionResults.map(entry=>entry.fullName).sort(),['CEM07 personal-view numeric choices retain values after sort and update for growth and shrink of both axes','CEM10 delayed keyboard menu opening cannot race a pointer toggle during CEM07'].sort());this.attach(report,'text/plain');complete.add(this);
});
