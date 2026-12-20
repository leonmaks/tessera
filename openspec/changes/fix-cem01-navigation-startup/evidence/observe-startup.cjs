const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http');
const base=path.resolve('openspec/changes/fix-cem01-navigation-startup/evidence/diagnostic-natural');fs.mkdirSync(base,{recursive:true});
const folder=path.join(base,String(process.pid));fs.mkdirSync(folder,{recursive:true});
const log=(event,data={})=>fs.appendFileSync(path.join(folder,'events.jsonl'),JSON.stringify({at:new Date().toISOString(),ms:performance.now(),event,...data})+'\n');
log('observer-loaded',{argv:process.argv,temp:process.env.TEMP,tmp:process.env.TMP});
const emit=http.Server.prototype.emit;
http.Server.prototype.emit=function(event,...args){
 if(event==='request'){const[request,response]=args;const id=crypto.randomUUID();log('http-start',{id,url:request.url,method:request.method});response.once('finish',()=>log('http-finish',{id,url:request.url,status:response.statusCode}));response.once('close',()=>log('http-close',{id,url:request.url,finished:response.writableFinished}));}
 return Reflect.apply(emit,this,[event,...args]);
};
const{createRequire}=require('node:module'),fromTest=createRequire(require.resolve('@playwright/test')),fromPlaywright=createRequire(fromTest.resolve('playwright')),{chromium}=fromPlaywright('playwright-core'),prototype=Object.getPrototypeOf(chromium),launch=prototype.launch;
prototype.launch=async function(...args){
 log('browser-launch-start');const browser=await Reflect.apply(launch,this,args);log('browser-launch-complete');
 const newContext=browser.newContext.bind(browser);
 browser.newContext=async function(...args){const context=await newContext(...args);log('context-created');const pages=[];const newPage=context.newPage.bind(context);
  context.newPage=async function(...args){const page=await newPage(...args),client=await context.newCDPSession(page),number=pages.length;const pending=new Map();let captured=false;
   const event=(name,data)=>log('cdp:'+name,{page:number,...data});
   for(const name of['Page.lifecycleEvent','Page.frameNavigated','Page.frameStartedLoading','Page.frameStoppedLoading','Runtime.exceptionThrown','Inspector.targetCrashed'])client.on(name,data=>event(name,data));
   client.on('Network.requestWillBeSent',data=>{pending.set(data.requestId,{url:data.request.url,type:data.type});event('Network.requestWillBeSent',{requestId:data.requestId,url:data.request.url,type:data.type});});
   client.on('Network.responseReceived',data=>event('Network.responseReceived',{requestId:data.requestId,url:data.response.url,status:data.response.status,type:data.type}));
   client.on('Network.loadingFailed',data=>{event('Network.loadingFailed',data);pending.delete(data.requestId);});
   client.on('Network.loadingFinished',async data=>{const request=pending.get(data.requestId);event('Network.loadingFinished',{...data,...request});pending.delete(data.requestId);if(request&&['Script','Document','Stylesheet'].includes(request.type)){try{const response=await client.send('Network.getResponseBody',{requestId:data.requestId});const file='response-'+crypto.createHash('sha256').update(request.url).digest('hex')+'.txt';fs.writeFileSync(path.join(folder,file),response.body,response.base64Encoded?'base64':'utf8');log('response-body',{url:request.url,file});}catch(error){log('body-observation-error',{message:String(error),request});}}});
   await client.send('Network.enable');await client.send('Runtime.enable');await client.send('Page.enable');await client.send('Page.setLifecycleEventsEnabled',{enabled:true});await client.send('Profiler.enable');await client.send('Profiler.start');
   const bounded=promise=>Promise.race([promise,new Promise((_,reject)=>{const timer=setTimeout(()=>reject(new Error('Diagnostic capture exceeded1000ms')),1000);timer.unref();})]);
   const capture=async()=>{if(captured)return;captured=true;log('capture-start',{page:number,pending:[...pending.entries()]});try{const result=await bounded(client.send('Profiler.stop'));fs.writeFileSync(path.join(folder,'cpu-'+number+'.json'),JSON.stringify(result));log('cpu-saved',{page:number});}catch(error){log('cpu-observation-error',{message:String(error)});}};
   const timer=setTimeout(()=>{void capture();},28000);timer.unref();
   const poll=setInterval(()=>{void bounded(client.send('Runtime.evaluate',{expression:'JSON.stringify({ready:document.readyState,url:location.href,title:document.title,root:document.getElementById("root")?.innerText.slice(0,300)})',returnByValue:true,timeout:1000})).then(result=>log('document-state',{page:number,result:result.result})).catch(error=>log('document-observation-error',{message:String(error),page:number}));},2000);poll.unref();
   pages.push({capture,timer,poll});log('page-observer-ready',{page:number});return page;
  };
  const close=context.close.bind(context);context.close=async function(...args){for(const page of pages){clearTimeout(page.timer);clearInterval(page.poll);await page.capture();}return close(...args);};return context;
 };
 return browser;
};
