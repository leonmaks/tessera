'use strict';
const fs=require('node:fs'),path=require('node:path'),w=require('node:worker_threads'),root=process.env.INPUT_CPU_ROOT;
if(root&&(w.isMainThread||typeof w.workerData?.path==='string')){
 const file=path.join(root,'clocks',`${process.pid}-${w.threadId}.jsonl`);
 function mark(kind,code){fs.appendFileSync(file,JSON.stringify({kind,pid:process.pid,thread:w.threadId,main:w.isMainThread,graphPath:w.workerData?.path,utcMs:Date.now(),hrNs:process.hrtime.bigint().toString(),code})+'\n');}
 mark('start');process.on('exit',code=>mark('end',code));
}
