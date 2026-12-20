'use strict';
// Intentionally injected waits for classifier qualification ONLY; never original tests.
const fs=require('node:fs'),path=require('node:path'),wt=require('node:worker_threads'),http=require('node:http');
const root=process.env.PC_LAB_ROOT,mode=process.env.PC_LAB_MODE;
if(!root||!['transport','postcommit','commit'].includes(mode))throw Error('Explicit laboratory scope required');
const base=path.resolve(root),waitMs=27000,log=path.join(base,`fault-${process.pid}-${wt.threadId}.jsonl`);
let armed=false,used=false,targetId,done=false;
function event(kind){fs.appendFileSync(log,JSON.stringify({kind,mode,pid:process.pid,thread:wt.threadId,hr:process.hrtime.bigint().toString(),at:Date.now(),waitMs})+'\n');}
function block(){used=true;event('fault-enter');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,waitMs);done=true;event('fault-return');}
if(!wt.isMainThread&&typeof wt.workerData?.path==='string'){
 if(typeof wt.workerData?.path!=='string'||!path.resolve(wt.workerData.path).startsWith(base+path.sep))throw Error('Worker graph outside lab');
 wt.parentPort.on('message',raw=>{if(raw?.payload?.command?.kind==='page.create'){armed=true;targetId=raw.id;}});
 if(mode==='commit'){
  const{DatabaseSync}=require('node:sqlite'),exec=DatabaseSync.prototype.exec;
  DatabaseSync.prototype.exec=function(...args){if(armed&&!used&&typeof args[0]==='string'&&args[0].trim()==='COMMIT')block();return Reflect.apply(exec,this,args);};
 }
 if(mode==='postcommit'){
  const post=wt.parentPort.postMessage.bind(wt.parentPort);
  wt.parentPort.postMessage=function(...args){if(armed&&!used&&args[0]?.id===targetId&&args[0]?.ok===true)block();return post(...args);};
 }
}else if(mode==='transport'){
 const emit=http.Server.prototype.emit;
 http.Server.prototype.emit=function(name,...args){
  if(name==='request'&&args[0]?.url==='/local/editor'){
   const res=args[1],end=res.end;
   res.end=function(...values){let body;try{body=JSON.parse(String(values[0]));}catch{}
    if(!used&&body?.focus&&body?.snapshot?.pages?.some(p=>p.content===`PC laboratory ${mode}`)){
     used=true;event('fault-enter');setTimeout(()=>{try{Reflect.apply(end,res,values);}finally{done=true;event('fault-return');}},waitMs);return res;
    }return Reflect.apply(end,this,values);
   };
  }return Reflect.apply(emit,this,[name,...args]);
 };
}
module.exports={get done(){return done;},get used(){return used;}};
