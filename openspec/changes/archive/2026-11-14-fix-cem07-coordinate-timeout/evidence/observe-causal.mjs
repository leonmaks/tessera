import {installKeyboardIntervention} from './keyboard-toggle-intervention.mjs';
import {beforeEach,afterEach} from 'vitest';
import {chromium} from '@playwright/test';
import {mkdirSync,appendFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
const dir=path.join(root,'diagnostic-'+Date.now());mkdirSync(dir);
let ordinal=0;const contexts=new Map();
const log=(event,details={})=>appendFileSync(path.join(dir,'events.jsonl'),JSON.stringify({at:new Date().toISOString(),event,...details})+'\n');
log('observer-loaded',{pid:process.pid});
beforeEach(context=>log('test-start',{name:context.task.name}));
const launch=chromium.launch.bind(chromium);
chromium.launch=async function(...args){
 log('browser-launch-start');const browser=await launch(...args);log('browser-launch-done');
 const newContext=browser.newContext.bind(browser);
 browser.newContext=async function(...args){
  log('context-start');const context=await newContext(...args);const number=++ordinal;contexts.set(context,number);
  await context.tracing.start({screenshots:true,snapshots:true,sources:true});log('context-done',{number});
  await context.addInitScript(installKeyboardIntervention);
  context.on('page',page=>{
   log('page-created',{number});page.on('pageerror',error=>log('page-error',{number,message:String(error)}));
   page.on('console',message=>{if(message.type()==='error')log('console-error',{number,text:message.text()});});
   page.on('framenavigated',frame=>{if(frame===page.mainFrame())log('navigate',{number,url:frame.url()});});
   page.on('request',request=>{if(request.url().includes('/local/editor'))log('semantic-request',{number,payload:request.postData()});});
  });
  const close=context.close.bind(context);context.close=async function(...args){await save(context);return close(...args);};
  return context;
 };
 return browser;
};
async function save(context){const number=contexts.get(context);if(number===undefined)return;contexts.delete(context);
 for(const [i,page] of context.pages().entries())if(!page.isClosed()){try{writeFileSync(path.join(dir,`context-${number}-page-${i}.html`),await page.content());writeFileSync(path.join(dir,`context-${number}-intervention.json`),JSON.stringify(await page.evaluate(()=>window.__cem07Intervention),null,2));}catch(error){log('dom-capture-error',{message:String(error)});}}
 await context.tracing.stop({path:path.join(dir,`context-${number}.zip`)});log('trace-saved',{number});
}
afterEach(async context=>{log('test-end',{name:context.task.name,state:context.task.result?.state});for(const browserContext of [...contexts.keys()]){try{await save(browserContext);}finally{await browserContext.close();}}});
