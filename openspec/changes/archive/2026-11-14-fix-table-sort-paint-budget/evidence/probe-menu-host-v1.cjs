'use strict';
const assert=require('node:assert/strict'),{Worker}=require('node:worker_threads'),http=require('node:http');
(async()=>{
 const worker=new Worker(`const {parentPort}=require('node:worker_threads'),{DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict');const db=new DatabaseSync(':memory:');parentPort.on('message',raw=>{db.exec('CREATE TABLE x(n INTEGER)');db.exec('BEGIN');assert.equal(db.prepare('INSERT INTO x VALUES(?)').run(7).changes,1);db.exec('COMMIT');assert.equal(db.prepare('SELECT n FROM x').get().n,7);assert.deepEqual(db.prepare('SELECT n FROM x').all().map(r=>r.n),[7]);assert.throws(()=>db.exec('INVALID SQL'));db.close();parentPort.postMessage({id:raw.id,ok:true,value:raw.payload});parentPort.close();});`,{eval:true,workerData:{path:':memory:'}});
 const exited=new Promise((resolve,reject)=>{worker.once('exit',code=>code===0?resolve():reject(Error('Worker exit '+code)));worker.once('error',reject);});
 const reply=new Promise(resolve=>worker.once('message',resolve));worker.postMessage({id:'probe',payload:{command:{kind:'probe'},operationId:'probe'}});assert.deepEqual(await reply,{id:'probe',ok:true,value:{command:{kind:'probe'},operationId:'probe'}});await exited;
 const server=http.createServer((req,res)=>{res.writeHead(200,{'content-type':'application/json'});res.end('{"ok":true}');});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{const response=await fetch(`http://127.0.0.1:${server.address().port}/local/editor`,{method:'POST',body:'null',signal:AbortSignal.timeout(2000)});assert.deepEqual(await response.json(),{ok:true});}finally{await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});}
 console.log('PROBE PASS: native SQL results/errors, worker reply, loopback HTTP preserved');
})().catch(error=>{console.error(error);process.exitCode=1;});
