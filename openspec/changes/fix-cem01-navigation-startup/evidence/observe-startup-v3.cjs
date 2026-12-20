const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http');
const base=path.resolve('openspec/changes/fix-cem01-navigation-startup/evidence/causal-tuple-v3-observers');
let folder;
let storageReady=false,droppedLogs=0;
const fallback=message=>{try{process.stderr.write('[CEM01 observer incomplete] '+String(message)+'\n');}catch{}};
try{fs.mkdirSync(base,{recursive:true});folder=fs.mkdtempSync(path.join(base,String(process.pid)+'-'));storageReady=true;}catch(error){fallback(error);}
const log=(event,data={})=>{try{if(!storageReady){droppedLogs++;return false;}fs.appendFileSync(path.join(folder,'events.jsonl'),JSON.stringify({at:new Date().toISOString(),ms:performance.now(),event,...data})+'\n');return true;}catch(error){droppedLogs++;fallback(error);return false;}};
const report=error=>{try{log('observation-error',{message:String(error)});}catch{fallback(error);}};
const safe=callback=>(...args)=>{try{const result=callback(...args);if(result&&typeof result.then==='function')void result.catch(report);}catch(error){report(error);}};
const write=(name,bytes,encoding)=>{try{fs.writeFileSync(path.join(folder,name),bytes,encoding);return true;}catch(error){report(error);return false;}};
const bounded=(promise,ms,label)=>{let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+' exceeded '+ms+'ms')),ms);timer.unref();})]).finally(()=>clearTimeout(timer));};
log('observer-loaded',{argv:process.argv,temp:process.env.TEMP,tmp:process.env.TMP,setupDeadline:1000,captureDeadline:1000});
const emit=http.Server.prototype.emit;
http.Server.prototype.emit=function(event,...args){try{if(event==='request'){const[request,response]=args,id=crypto.randomUUID();log('http-start',{id,url:request.url,method:request.method});response.once('finish',safe(()=>log('http-finish',{id,url:request.url,status:response.statusCode})));response.once('close',safe(()=>log('http-close',{id,url:request.url,finished:response.writableFinished})));}}catch(error){report(error);}return Reflect.apply(emit,this,[event,...args]);};
async function attach(context,page,number){
 let cancelled=false,client,profileStarted=false,captured=false,timer,poll;
 const pending=new Map();
 const capture=async()=>{if(captured)return;captured=true;try{log('capture-start',{page:number,pending:[...pending.entries()],profileStarted});if(profileStarted&&client){const result=await bounded(client.send('Profiler.stop'),1000,'CPU capture');if(write('cpu-'+number+'.json',JSON.stringify(result)))log('cpu-saved',{page:number});}}catch(error){report(error);}};
 const cleanup=()=>{clearTimeout(timer);clearInterval(poll);};
 const operation=(async()=>{
  client=await context.newCDPSession(page);if(cancelled){void client.detach().catch(report);return;}
  const event=(name,data)=>log('cdp:'+name,{page:number,...data});
  for(const name of['Page.lifecycleEvent','Page.frameNavigated','Page.frameStartedLoading','Page.frameStoppedLoading','Runtime.exceptionThrown','Inspector.targetCrashed'])client.on(name,safe(data=>event(name,data)));
  client.on('Network.requestWillBeSent',safe(data=>{pending.set(data.requestId,{url:data.request.url,type:data.type});event('Network.requestWillBeSent',{requestId:data.requestId,url:data.request.url,type:data.type});}));
  client.on('Network.responseReceived',safe(data=>event('Network.responseReceived',{requestId:data.requestId,url:data.response.url,status:data.response.status,type:data.type})));
  client.on('Network.loadingFailed',safe(data=>{event('Network.loadingFailed',data);pending.delete(data.requestId);}));
  client.on('Network.loadingFinished',safe(async data=>{const request=pending.get(data.requestId);event('Network.loadingFinished',{...data,...request});pending.delete(data.requestId);if(request&&['Script','Document','Stylesheet'].includes(request.type)&&!cancelled){const response=await bounded(client.send('Network.getResponseBody',{requestId:data.requestId}),1000,'Response body capture');const name='response-'+crypto.createHash('sha256').update(request.url).digest('hex')+'.txt';if(write(name,response.body,response.base64Encoded?'base64':'utf8'))log('response-body',{url:request.url,file:name});}}));
  for(const[command,params]of[['Network.enable'],['Runtime.enable'],['Page.enable'],['Page.setLifecycleEventsEnabled',{enabled:true}],['Profiler.enable'],['Profiler.start']]){if(cancelled)return;await client.send(command,params);}
  if(cancelled)return;profileStarted=true;
  timer=setTimeout(safe(capture),28000);timer.unref();
  poll=setInterval(safe(async()=>{const result=await bounded(client.send('Runtime.evaluate',{expression:'JSON.stringify({ready:document.readyState,url:location.href,title:document.title,root:document.getElementById("root")?.innerText.slice(0,300)})',returnByValue:true,timeout:750}),1000,'Readiness observation');log('document-state',{page:number,result:result.result});}),2000);poll.unref();
  log('page-observer-ready',{page:number});
 })();
 try{await bounded(operation,1000,'Complete CDP attachment/setup');return{capture,cleanup};}catch(error){cancelled=true;cleanup();report(error);if(client)void client.detach().catch(report);log('page-observer-incomplete',{page:number});return{capture:async()=>{},cleanup};}
}
try{
 const{createRequire}=require('node:module'),fromTest=createRequire(require.resolve('@playwright/test')),fromPlaywright=createRequire(fromTest.resolve('playwright')),{chromium}=fromPlaywright('playwright-core'),prototype=Object.getPrototypeOf(chromium),launch=prototype.launch;
 prototype.launch=async function(...args){log('browser-launch-start');const browser=await Reflect.apply(launch,this,args);log('browser-launch-complete');
  try{const newContext=browser.newContext.bind(browser);browser.newContext=async function(...args){const context=await newContext(...args);try{log('context-created');const pages=[],newPage=context.newPage.bind(context);context.newPage=async function(...args){const page=await newPage(...args);try{pages.push(await attach(context,page,pages.length));}catch(error){report(error);}return page;};const close=context.close.bind(context);context.close=async function(...args){try{for(const observer of pages){observer.cleanup();await bounded(observer.capture(),1000,'Close capture');}}catch(error){report(error);}finally{return await close(...args);}};}catch(error){report(error);}return context;};}catch(error){report(error);}return browser;
 };
}catch(error){report(error);}
process.once('exit',()=>{try{log('observer-exit',{droppedLogs});}catch{}});
