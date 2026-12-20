import {Before,defineStep,type World} from '@cucumber/cucumber';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
mkdirSync('.tmp',{recursive:true});const directory=mkdtempSync(`.tmp/rich-block-tables-stage-2-bdd-${process.pid}-`);
const scenarios=new WeakMap<object,{id:string;steps:readonly string[];seen:number;executed:boolean}>();
Before({tags:'@rich-tables-stage-2'},function(this:World,{pickle}){const id=pickle.name.match(/^RTS2\d\d\b/)?.[0];assert(id,'Missing stage2 scenario ID');scenarios.set(this,{id,steps:pickle.steps.map(s=>s.text),seen:0,executed:false});});
defineStep(/^RTS: (.*)$/,{timeout:180000},function(this:World,text:string){
 const scenario=scenarios.get(this);assert(scenario);assert.equal(scenario.steps[scenario.seen++],`RTS: ${text}`);if(scenario.executed)return;
 const id=Number(scenario.id.slice(3)),unit=id===204||id===205?'tests/unit/rich-table-sort.test.ts':id===206||id===212?'tests/unit/rich-table-view.test.ts':id>=216&&id<=219?'tests/unit/rich-table-view-preferences.test.ts':undefined,report=`${directory}/${scenario.id}.json`;
 const args=unit?['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run',unit,'--testNamePattern',`\\b${scenario.id}\\b`,'--maxWorkers=1','--reporter=json',`--outputFile=${report}`]:['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/rich-block-table-views.spec.ts','--grep',`\\b${scenario.id}\\b`,'--max-failures=1','--retries=0',`--output=${directory}/${scenario.id}-artifacts`,'--reporter=json'];
 execFileSync(process.execPath,args,{windowsHide:true,encoding:'utf8',timeout:170000,maxBuffer:16*1024*1024,env:{...process.env,VITEST_MAX_WORKERS:'1',...(!unit?{PLAYWRIGHT_JSON_OUTPUT_FILE:report}:{})}});
 const raw:unknown=JSON.parse(readFileSync(report,'utf8'));assert(raw&&typeof raw==='object');
 if(unit){assert('numPassedTests'in raw&&typeof raw.numPassedTests==='number'&&raw.numPassedTests>0,'No executed selected test');assert('numFailedTests'in raw&&raw.numFailedTests===0);}else{assert('stats'in raw&&raw.stats&&typeof raw.stats==='object');const stats=raw.stats;assert('expected'in stats&&typeof stats.expected==='number'&&stats.expected>0);assert('unexpected'in stats&&stats.unexpected===0);assert('flaky'in stats&&stats.flaky===0);assert('skipped'in stats&&stats.skipped===0);}
 if(id===207){const boundaryReport=`${directory}/RTS207-boundary.json`;execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run','tests/contracts/rich-block-table-views.test.ts','--testNamePattern','\\bRTS207\\b','--maxWorkers=1','--reporter=json',`--outputFile=${boundaryReport}`],{windowsHide:true,encoding:'utf8',timeout:170000,maxBuffer:16*1024*1024,env:{...process.env,VITEST_MAX_WORKERS:'1'}});const boundary:unknown=JSON.parse(readFileSync(boundaryReport,'utf8'));assert(boundary&&typeof boundary==='object'&&'numPassedTests'in boundary&&typeof boundary.numPassedTests==='number'&&boundary.numPassedTests>0&&'numFailedTests'in boundary&&boundary.numFailedTests===0);}
 scenario.executed=true;
});
