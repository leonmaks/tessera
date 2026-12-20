const fs=require('node:fs'),path=require('node:path');
const targetTitle='performance fixed 100x50 stable row sort click to local paint budget';let folder,dropped=0;
const root=path.resolve(process.env.SORT_PROFILE_OUTPUT||'openspec/changes/fix-table-sort-paint-budget/evidence/unconfigured');
try{folder=fs.mkdtempSync(path.join(root,process.pid+'-'));}catch(error){process.stderr.write('[sort observation incomplete] '+String(error)+'\n');}
function write(name,data,append=false){try{if(name==='sort-cpu.json'&&Buffer.byteLength(data)>64*1024*1024)throw Error('CPU profile file bound exceeded');if(!folder)throw Error('No observation directory');fs[append?'appendFileSync':'writeFileSync'](path.join(folder,name),data);return true;}catch{dropped++;return false;}}
function log(event,data={}){write('events.jsonl',JSON.stringify({at:new Date().toISOString(),ms:performance.now(),event,...data})+'\n',true);}
function safe(fn){return(...args)=>{try{Promise.resolve(fn(...args)).catch(error=>log('observation-error',{error:String(error)}));}catch(error){log('observation-error',{error:String(error)});}};}
function bounded(promise,label,ms=20000){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' observation timeout')),ms);timer.unref();})]).finally(()=>clearTimeout(timer));}
log('loaded',{argv:process.argv});
async function attach(browser,context,page){
 let renderer,session,started=false,tracing=false,cancelled=false,capturePromise,timer,traceBytes=0,traceDropped=0,measurements=0;
 let traceDone;const completion=new Promise(resolve=>{traceDone=resolve;});
 const capture=reason=>capturePromise??=(async()=>{
  clearTimeout(timer);log('capture-start',{reason,started,tracing,measurements});
  const tasks=[];
  if(started)tasks.push((async()=>{const cpu=await bounded(renderer.send('Profiler.stop'),'CPU stop');if(write('sort-cpu.json',JSON.stringify(cpu)))log('cpu-saved',{startTime:cpu.profile.startTime,endTime:cpu.profile.endTime});})());
  if(tracing)tasks.push((async()=>{await bounded(session.send('Tracing.end'),'trace end');await bounded(completion,'trace complete');})());
  const outcomes=await Promise.allSettled(tasks);log('capture-end',{reason,measurements,traceBytes,traceDropped,outcomes:outcomes.map(o=>({status:o.status,error:o.status==='rejected'?String(o.reason):undefined}))});
 })();
 const setup=(async()=>{
  await page.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{const style=document.createElement('style');style.id='sort322-border-counterfactual';style.textContent='.rich-block table{border-collapse:collapse!important;border-spacing:0!important}';document.head.append(style);},{once:true});});
  renderer=await context.newCDPSession(page);if(cancelled){await renderer.detach();return;}
  session=await browser.newBrowserCDPSession();if(cancelled){await session.detach();return;}
  session.on('Tracing.dataCollected',safe(({value})=>{const data=value.map(e=>JSON.stringify(e)).join('\n')+'\n',size=Buffer.byteLength(data);if(traceBytes+size>256*1024*1024){traceDropped+=value.length;return;}if(write('sort-timeline.jsonl',data,true))traceBytes+=size;else traceDropped+=value.length;}));
  session.on('Tracing.tracingComplete',safe(data=>{log('tracing-complete',{...data,traceBytes,traceDropped,dropped});traceDone();}));
  for(const name of ['Runtime.exceptionThrown','Inspector.targetCrashed'])renderer.on(name,safe(data=>log(name,data)));
  await renderer.send('Runtime.enable');if(cancelled)return;
  await renderer.send('Profiler.enable');if(cancelled)return;
  await renderer.send('Profiler.setSamplingInterval',{interval:2000});await renderer.send('Profiler.start');started=true;if(cancelled)return;
  await session.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,disabled-by-default-v8.gc',transferMode:'ReportEvents'});tracing=true;if(cancelled)return;
  const evaluate=page.evaluate.bind(page);
  page.evaluate=async function(fn,...args){
   // Observe the unchanged benchmark's completed measurement, after its native result exists.
   const measured=typeof fn==='function'&&fn.toString().includes('tableStage2Metric')&&/m\.end\s*-\s*m\.start/.test(fn.toString());
   let result;try{result=await evaluate(fn,...args);}catch(error){log('native-evaluate-rejected',{error:String(error)});throw error;}
   if(measured){
    const ordinal=measurements++;
    try{
     const marker=await bounded(evaluate(ordinal=>{const m=window.tableStage2Metric;if(!m||!m.done||!Number.isFinite(m.start)||!Number.isFinite(m.end)||m.end<m.start)throw Error('Missing original completed metric');performance.measure('sort-profile-'+ordinal,{start:m.start,end:m.end});return{ordinal,start:m.start,end:m.end,timeOrigin:performance.timeOrigin,done:m.done,counterfactual:document.getElementById('sort322-border-counterfactual')?.textContent,cells:document.querySelectorAll('.rich-block td,.rich-block th').length,borders:[...new Set(Array.from(document.querySelectorAll('.rich-block table'),table=>getComputedStyle(table).borderCollapse))],spacing:[...new Set(Array.from(document.querySelectorAll('.rich-block table'),table=>getComputedStyle(table).borderSpacing))]};},ordinal),'completed metric',1000);
     log('sort-measurement',{...marker,value:result});
     await bounded(evaluate(ordinal=>{const style=document.getElementById('sort322-border-counterfactual');if(!style)throw Error('Missing paired style');const mode=(ordinal+1)%4<2?'collapse':'separate';style.textContent='.rich-block table{border-collapse:'+mode+'!important;border-spacing:0!important}';},ordinal),'paired mode switch',1000);
    }catch(error){log('measurement-observation-incomplete',{ordinal,error:String(error)});}
    if(measurements===120){try{await bounded(capture('all120-original-measurements'),'aggregate capture',45000);}catch(error){log('capture-incomplete',{error:String(error)});}}
   }
   return result;
  };
  timer=setTimeout(safe(()=>capture('570-second-safety')),570000);timer.unref();log('ready');
 })();
 try{await bounded(setup,'setup');}catch(error){cancelled=true;log('setup-incomplete',{error:String(error)});void setup.finally(()=>capture('late-setup-cleanup')).catch(error=>log('cleanup-error',{error:String(error)}));}
 return{capture};
}
try{
 const {createRequire}=require('node:module'),fromTest=createRequire(require.resolve('@playwright/test')),fromPlaywright=createRequire(fromTest.resolve('playwright')),{chromium}=fromPlaywright('playwright-core');
 const proto=Object.getPrototypeOf(chromium),launch=proto.launch;
 proto.launch=async function(...args){const browser=await Reflect.apply(launch,this,args),newContext=browser.newContext.bind(browser);browser.newContext=async function(...args){const context=await newContext(...args),newPage=context.newPage.bind(context),close=context.close.bind(context),observers=[];context.newPage=async function(...args){const page=await newPage(...args);let selected=false;try{const info=fromTest('@playwright/test').test.info();if(info.title!==targetTitle){log('not-target',{title:info.title});return page;}fs.writeFileSync(path.join(root,'first-page.claim'),JSON.stringify({pid:process.pid,at:new Date().toISOString(),title:info.title,file:info.file,retry:info.retry}),{flag:'wx'});selected=true;}catch(error){if(error.code!=='EEXIST')log('observation-error',{error:String(error)});}if(selected){try{observers.push(await attach(browser,context,page));}catch(error){log('observation-error',{error:String(error)});}}return page;};context.close=async function(...args){try{for(const observer of observers)await bounded(observer.capture('context-close'),'close capture',45000);}catch(error){log('capture-incomplete',{error:String(error)});}return close(...args);};return context;};return browser;};
}catch(error){log('observation-error',{error:String(error)});}
process.once('exit',()=>log('observer-exit',{dropped}));
