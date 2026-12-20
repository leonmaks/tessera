import {Before,defineStep,type World} from '@cucumber/cucumber';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

interface TableScenario {readonly name:string;readonly id:string;executed:boolean;readonly expectedSteps:readonly string[];seenSteps:number;}
const scenarios=new WeakMap<object,TableScenario>();
// Runtime output stays usable after the OpenSpec change is archived, without
// rewriting immutable historical acceptance evidence on a future BDD run.
mkdirSync('.tmp',{recursive:true});
const evidence=mkdtempSync(`.tmp/rich-block-tables-stage-1-bdd-${process.pid}-`);

Before({tags:'@rich-tables-stage-1'},function(this:World,{pickle}){
 const id=pickle.name.match(/^RBT\d+/)?.[0]??'settlement-regression';
 scenarios.set(this,{name:pickle.name,id,executed:false,expectedSteps:pickle.steps.map(step=>step.text),seenSteps:0});
});

// Each behavior delegates to an actual independently asserted runtime or browser test.
// The bridge requires a selected executed test: missing/unimplemented tests are RED,
// never a fixture-specific success or a skipped acceptance scenario.
defineStep(/^RBT: (.*)$/, {timeout:180000},function(this:World,text:string){
 const subject=scenarios.get(this);assert(subject,'Table scenario setup missing');
 assert.equal(subject.expectedSteps[subject.seenSteps],`RBT: ${text}`);subject.seenSteps++;
 if(subject.executed)return;
 const signature=createHash('sha256').update(subject.name).digest('hex').slice(0,12);
 const report=`${evidence}/bdd-${subject.id}-${signature}.json`;
 const isSettlement=['RBT22','RBT23','RBT24'].includes(subject.id);
 const source=subject.id==='RBT22'?'tests/contracts/rich-block-tables.test.ts':isSettlement?'tests/unit/rich-table-settlement.test.ts':'tests/e2e/rich-block-tables.spec.ts';
 const pattern=subject.id==='settlement-regression'?`${subject.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}$`:`\\b${subject.id}\\b`;
 const args=isSettlement?['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run',source,'--testNamePattern',pattern,'--maxWorkers=1','--reporter=json',`--outputFile=${report}`]:['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test',source,'--grep',pattern,'--max-failures=1','--retries=0',`--output=${evidence}/artifacts-${subject.id}-${signature}`,'--reporter=json'];
 let output:string;
 try{output=execFileSync(process.execPath,args,{encoding:'utf8',timeout:170000,windowsHide:true,maxBuffer:16*1024*1024,env:{...process.env,VITEST_MAX_WORKERS:'1',...(!isSettlement?{PLAYWRIGHT_JSON_OUTPUT_FILE:report}:{})}});}
 catch(error){throw new Error(`Acceptance ${subject.id} failed (${source}). ${error instanceof Error?error.message:String(error)}`);}
 if(isSettlement){
  const raw:unknown=JSON.parse(readFileSync(report,'utf8'));
  assert(raw&&typeof raw==='object'&&'numPassedTests'in raw&&typeof raw.numPassedTests==='number'&&raw.numPassedTests>0,'No executed settlement acceptance tests');
  assert('numFailedTests'in raw&&raw.numFailedTests===0,'Settlement acceptance failure');
 }else{
  if(output.trim())writeFileSync(report+'.stdout.txt',output);
  const raw:unknown=JSON.parse(readFileSync(report,'utf8'));
  assert(raw&&typeof raw==='object'&&'stats'in raw&&raw.stats&&typeof raw.stats==='object'&&'expected'in raw.stats&&typeof raw.stats.expected==='number'&&raw.stats.expected>0,'No executed browser acceptance tests');
  assert('unexpected'in raw.stats&&raw.stats.unexpected===0,'Browser acceptance failure');
  assert('flaky'in raw.stats&&raw.stats.flaky===0,'Flaky browser acceptance is not a pass');
  assert('skipped'in raw.stats&&raw.stats.skipped===0,'Skipped browser acceptance is not a pass');
 }
 subject.executed=true;
});
