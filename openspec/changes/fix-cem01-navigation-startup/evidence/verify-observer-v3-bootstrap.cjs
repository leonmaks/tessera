const assert=require('node:assert/strict'),http=require('node:http'),{createRequire}=require('node:module');
assert(require.cache[require.resolve('./observe-startup-v3.cjs')],'Observer preload did not load');
const fromTest=createRequire(require.resolve('@playwright/test')),fromPlaywright=createRequire(fromTest.resolve('playwright')),{chromium}=fromPlaywright('playwright-core');
assert(Object.getPrototypeOf(chromium).launch.toString().includes('browser-launch-start'),'Browser observer hook missing');
assert(http.Server.prototype.emit.toString().includes('http-start'),'HTTP observer hook missing');
process.stdout.write(JSON.stringify({status:'BOOTSTRAP_PASS',observerLoaded:true,browserHookInstalled:true,httpHookInstalled:true,browserExecuted:false,nodeOptions:process.env.NODE_OPTIONS})+'\n');
