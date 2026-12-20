import{Before,defineStep,type World}from'@cucumber/cucumber';
import{execFileSync}from'node:child_process';
import{mkdirSync,mkdtempSync,readFileSync}from'node:fs';
import assert from'node:assert/strict';
import{z}from'zod';
const executed=new WeakSet<object>();
Before({tags:'@rts216-identity-restoration'},function(this:World){executed.delete(this);});
defineStep(/^RTS216: (.*)$/,{timeout:180000},function(this:World,_text:string){
 if(executed.has(this))return;mkdirSync('.tmp',{recursive:true});const directory=mkdtempSync('.tmp/rts216-bdd-'),report=`${directory}/report.json`;
 execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run','tests/unit/rts216-identity-restoration.test.ts','--maxWorkers=1','--reporter=json',`--outputFile=${report}`],{windowsHide:true,timeout:170000,maxBuffer:16*1024*1024,env:{...process.env,VITEST_MAX_WORKERS:'1'}});
 const result=z.object({numPassedTests:z.literal(2),numFailedTests:z.literal(0),numPendingTests:z.literal(0),testResults:z.array(z.object({assertionResults:z.array(z.object({fullName:z.string(),status:z.literal('passed')}))})).length(1)}).parse(JSON.parse(readFileSync(report,'utf8')));
 assert.deepEqual(result.testResults[0]!.assertionResults.map(item=>item.fullName).sort(),['RTS216-ID delayed identity does not expose unscoped filter controls and retains the saved predicate','RTS216-LEGACY unsupported identity retains usable session-only filtering without graph writes'].sort());this.attach(report,'text/plain');executed.add(this);
});
