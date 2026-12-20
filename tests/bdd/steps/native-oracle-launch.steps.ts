import {Before,defineStep,type World} from '@cucumber/cucumber';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {z} from 'zod';
const done=new WeakSet<object>();
Before({tags:'@native-oracle-launch'},function(this:World){done.delete(this);});
defineStep(/^NOR: (.*)$/,{timeout:60000},function(this:World,_text:string){
 if(done.has(this))return;mkdirSync('.tmp',{recursive:true});const directory=mkdtempSync('.tmp/native-oracle-bdd-'),report=directory+'/report.json';
 execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run','tests/unit/native-oracle-launch.test.ts','--maxWorkers=1','--reporter=json','--outputFile='+report],{windowsHide:true,timeout:55000,maxBuffer:1024*1024,env:{...process.env,VITEST_MAX_WORKERS:'1'}});
 const result=z.object({numPassedTests:z.literal(5),numFailedTests:z.literal(0),numPendingTests:z.literal(0),testResults:z.array(z.object({assertionResults:z.array(z.object({fullName:z.string(),status:z.literal('passed')})).length(5)})).length(1)}).parse(JSON.parse(readFileSync(report,'utf8')));
 assert.deepEqual(result.testResults[0]!.assertionResults.map(x=>x.fullName.match(/^NOR\d\d/)?.[0]).sort(),['NOR01','NOR02','NOR03','NOR04','NOR05']);
 this.attach(report,'text/plain');done.add(this);
});
