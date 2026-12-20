'use strict';
// Diagnostic preload only: observe existing calls, never retry or alter their values.
const fs=require('node:fs'),path=require('node:path'),{performance,PerformanceObserver}=require('node:perf_hooks'),dc=require('node:diagnostics_channel'),wt=require('node:worker_threads'),http=require('node:http');
const root=process.env.MENU_HOST_OBSERVATION;
if(root&&(wt.isMainThread||typeof wt.workerData?.path==='string')){
 const file=path.join(root,`${process.pid}-${wt.threadId}.jsonl`),fd=fs.openSync(file,'wx'),limit=8*1024*1024;
 let bytes=0,dropped=0,buffer='',closed=false,writeError;
 function record(kind,data={}){if(closed)return;const line=JSON.stringify({at:Date.now(),mono:performance.now(),hr:process.hrtime.bigint().toString(),pid:process.pid,thread:wt.threadId,kind,...data})+'\n';if(bytes+Buffer.byteLength(buffer)+Buffer.byteLength(line)>limit){dropped++;return;}buffer+=line;}
 function flush(){if(closed||!buffer)return;try{const chunk=buffer;buffer='';fs.writeSync(fd,chunk);bytes+=Buffer.byteLength(chunk);}catch(e){writeError=String(e);process.stderr.write('MENU_OBSERVER_WRITE_FAILURE '+writeError+'\n');}}
 function brief(raw){if(!raw||typeof raw!=='object')return{read:raw===null};const p=raw.payload??raw;return{id:typeof raw.id==='string'?raw.id:undefined,ok:typeof raw.ok==='boolean'?raw.ok:undefined,operationId:typeof p.operationId==='string'?p.operationId:undefined,revision:p.revision,command:p.command?.kind,query:p.kind==='query'?p.name:undefined,close:raw.close===true};}
 record('start',{surface:'main-and-graph-workers-only',main:wt.isMainThread,entry:path.basename(process.argv[1]||''),graphPath:wt.workerData?.path,node:process.version,limit});
 let prior=performance.now(),cpu=process.cpuUsage();
 const beat=setInterval(()=>{const now=performance.now(),next=process.cpuUsage();record('sample',{elapsed:now-prior,cpuUserUs:next.user-cpu.user,cpuSystemUs:next.system-cpu.system,memory:process.memoryUsage(),resource:process.resourceUsage()});prior=now;cpu=next;flush();},250);beat.unref();
 const gc=new PerformanceObserver(list=>{for(const e of list.getEntries())record('gc',{start:e.startTime,duration:e.duration,detail:e.detail});});gc.observe({entryTypes:['gc']});
 const requests=new WeakMap();let sequence=0;
 for(const name of ['create','bodySent','headers','trailers','error'])dc.channel('undici:request:'+name).subscribe(event=>{const r=event.request;if(!r||r.path!=='/local/editor'||!String(r.origin).startsWith('http://127.0.0.1:'))return;let id=requests.get(r);if(!id){id=++sequence;requests.set(r,id);}record('fetch-'+name,{request:id,origin:String(r.origin),status:event.response?.statusCode,error:event.error?String(event.error):undefined});});
 const emit=http.Server.prototype.emit;http.Server.prototype.emit=function(event,...args){if(event==='request'&&args[0]?.url==='/local/editor'){const req=args[0],res=args[1],id=++sequence;record('http-request',{request:id,port:req.socket.localPort});res.once('finish',()=>record('http-finish',{request:id,status:res.statusCode}));res.once('close',()=>record('http-close',{request:id,finished:res.writableFinished}));res.once('error',error=>record('http-error',{request:id,error:String(error)}));req.once('aborted',()=>record('http-aborted',{request:id}));}return Reflect.apply(emit,this,[event,...args]);};
 const post=wt.Worker.prototype.postMessage;wt.Worker.prototype.postMessage=function(...args){if(args[0]&&typeof args[0].id==='string')record('worker-send',{worker:this.threadId,...brief(args[0])});return Reflect.apply(post,this,args);};
 const workerEmit=wt.Worker.prototype.emit;wt.Worker.prototype.emit=function(event,...args){if(event==='message'&&args[0]&&typeof args[0].id==='string')record('worker-reply',{worker:this.threadId,...brief(args[0])});return Reflect.apply(workerEmit,this,[event,...args]);};
 if(wt.parentPort&&typeof wt.workerData?.path==='string'){
  wt.parentPort.on('message',message=>record('worker-receive',brief(message)));
  const parentPost=wt.parentPort.postMessage.bind(wt.parentPort);wt.parentPort.postMessage=function(...args){record('worker-return',brief(args[0]));return parentPost(...args);};
  const {DatabaseSync}=require('node:sqlite');const exec=DatabaseSync.prototype.exec;
  DatabaseSync.prototype.exec=function(...args){const start=performance.now(),threadStart=process.threadCpuUsage(),call=++sequence,verb=typeof args[0]==='string'?args[0].trim().split(/\s+/)[0]:undefined;record('sqlite-exec-enter',{call,start,verb});let failed=false;try{return Reflect.apply(exec,this,args);}catch(e){failed=true;throw e;}finally{const end=performance.now();record('sqlite-exec',{call,start,duration:end-start,verb,failed,threadCpu:process.threadCpuUsage(threadStart)});}};
  const prepare=DatabaseSync.prototype.prepare;
  DatabaseSync.prototype.prepare=function(...args){const start=performance.now();let result;try{result=Reflect.apply(prepare,this,args);}finally{const duration=performance.now()-start;if(duration>=10)record('sqlite-prepare',{start,duration});}for(const method of ['run','all','get']){const original=result[method];result[method]=function(...bindings){const begin=performance.now();let failed=false;try{return Reflect.apply(original,this,bindings);}catch(e){failed=true;throw e;}finally{const duration=performance.now()-begin;if(duration>=10)record('sqlite-statement',{method,start:begin,duration,failed});}};}return result;};
  record('graph-observer-ready');
 }
 process.on('uncaughtExceptionMonitor',error=>{record('uncaught',{error:String(error)});flush();});
 process.on('exit',code=>{clearInterval(beat);record('end',{code,bytes,dropped,writeError});flush();closed=true;fs.closeSync(fd);});
}
