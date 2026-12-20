import assert from 'node:assert/strict';
import {Given,When,Then} from '@cucumber/cucumber';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
interface VerifyWorld {caller:Record<string,string>;runs:Record<string,unknown>[];status:number}
Given('a verification caller without shell or worker configuration',function(this:VerifyWorld){this.caller={Path:'C:\\Windows'};this.runs=[];});
const probe=(command:string)=>command==='where.exe'?{status:0,stdout:'G:\\Git\\cmd\\git.exe'}:{status:command==='G:\\Git\\usr\\bin\\sh.exe'?0:1};
When('verification uses a Git installation on another drive',async function(this:VerifyWorld){const api=await import(pathToFileURL(resolve('scripts/verify.mjs')).href);this.status=api.runVerification({env:this.caller,platform:'win32',probe,spawn:(_exe:string,_args:string[],options:Record<string,unknown>)=>{this.runs.push(options);return{status:0};}});});
Then('all five verification stages use the prepared child environment',function(this:VerifyWorld){assert.equal(this.status,0);assert.equal(this.runs.length,5);for(const run of this.runs)assert.deepEqual(run.env,{Path:'C:\\Windows;G:\\Git\\usr\\bin',VITEST_MAX_WORKERS:'1'});assert.deepEqual(this.caller,{Path:'C:\\Windows'});});
When('the second verification stage fails',async function(this:VerifyWorld){const api=await import(pathToFileURL(resolve('scripts/verify.mjs')).href);this.status=api.runVerification({env:this.caller,platform:'win32',probe,spawn:(_exe:string,_args:string[],options:Record<string,unknown>)=>{this.runs.push(options);return{status:this.runs.length===2?23:0};}});});
Then('verification returns that failure and starts no later stage',function(this:VerifyWorld){assert.equal(this.status,23);assert.equal(this.runs.length,2);});
When('no usable verification shell exists',async function(this:VerifyWorld){const api=await import(pathToFileURL(resolve('scripts/verify.mjs')).href);assert.throws(()=>api.runVerification({env:this.caller,platform:'win32',probe:()=>({status:1}),spawn:()=>{this.runs.push({});return{status:0};}}),/No usable POSIX shell/);this.status=1;});
Then('verification reports the missing shell before starting any stage',function(this:VerifyWorld){assert.equal(this.status,1);assert.equal(this.runs.length,0);});
