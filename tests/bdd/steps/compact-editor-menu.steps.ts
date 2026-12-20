import {Before,defineStep,type World} from '@cucumber/cucumber';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const cases=new WeakMap<object,{id:string;ran:boolean}>();
Before({tags:'@compact-editor-menu'},function(this:World,{pickle}){const id=pickle.name.match(/^CEM\d\d/)?.[0];assert(id);cases.set(this,{id,ran:false});});
defineStep(/^CEM: (.*)$/,{timeout:240000},function(this:World,_text:string){const scenario=cases.get(this);assert(scenario);if(scenario.ran)return;mkdirSync('.tmp',{recursive:true});const report=`.tmp/compact-bdd-${scenario.id}-${Date.now()}.json`;execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/compact-editor-menu.spec.ts','--grep',scenario.id,'--retries=0','--reporter=json'],{windowsHide:true,timeout:230000,maxBuffer:16*1024*1024,env:{...process.env,PLAYWRIGHT_JSON_OUTPUT_FILE:report}});const result:unknown=JSON.parse(readFileSync(report,'utf8'));assert(result&&typeof result==='object'&&'stats'in result&&result.stats&&typeof result.stats==='object');const stats=result.stats;assert('expected'in stats&&typeof stats.expected==='number'&&stats.expected>0);assert('unexpected'in stats&&stats.unexpected===0);assert('skipped'in stats&&stats.skipped===0);scenario.ran=true;});
