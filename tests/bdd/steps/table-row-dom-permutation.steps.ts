import {Before,defineStep,type World} from '@cucumber/cucumber';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {z} from 'zod';
const executed=new WeakSet<object>();
Before({tags:'@table-row-dom-permutation'},function(this:World){executed.delete(this);});
defineStep(/^RDP: (.*)$/,{timeout:120000},function(this:World,_text:string){
 if(executed.has(this))return;mkdirSync('.tmp',{recursive:true});const directory=mkdtempSync('.tmp/row-dom-bdd-'),report=`${directory}/report.json`;
 execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run','tests/unit/table-row-dom-permutation.test.ts','--maxWorkers=1','--reporter=json',`--outputFile=${report}`],{windowsHide:true,timeout:110000,maxBuffer:16*1024*1024,env:{...process.env,VITEST_MAX_WORKERS:'1'}});
 const result=z.object({numPassedTests:z.literal(2),numFailedTests:z.literal(0),numPendingTests:z.literal(0),testResults:z.array(z.object({assertionResults:z.array(z.object({fullName:z.string(),status:z.literal('passed')}))})).length(1)}).parse(JSON.parse(readFileSync(report,'utf8')));
 assert.deepEqual(result.testResults[0]!.assertionResults.map(entry=>entry.fullName).sort(),['RDP01 sorting and undo move unchanged native rows without rewriting cell content','RDP02 seeded row permutations preserve native DOM while duplicate replacement and text edits still reconcile'].sort());
 this.attach(report,'text/plain');executed.add(this);
});
