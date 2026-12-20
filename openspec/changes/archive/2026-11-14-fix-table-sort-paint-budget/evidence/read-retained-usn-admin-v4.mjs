import fs from'node:fs';import{execFileSync,spawn}from'node:child_process';import{createHash}from'node:crypto';import{StringDecoder}from'node:string_decoder';import{csvFields}from'./usn-exact-csv.mjs';import{validateHeader,versionedFields}from'./usn-versioned-csv.mjs';
const output='openspec/changes/fix-table-sort-paint-budget/evidence/page-create-usn-admin-v4.json';if(fs.existsSync(output))throw Error('Read already recorded');
const allowed=new Set(['editor-e2e-1794649002640.sqlite','editor-e2e-1794649002640.sqlite-journal']),normalize=x=>x.trim().toLowerCase().replace(/\s+/g,''),decode=b=>b.subarray(0,200).includes(0)?b.toString('utf16le'):b.toString('utf8');
let result;
try{
 const query=decode(execFileSync('C:/Windows/System32/fsutil.exe',['usn','queryjournal','E:'],{timeout:5000,maxBuffer:1024*1024,windowsHide:true})),first=query.match(/^First Usn\s*:\s*(0x[0-9a-f]+)/im)?.[1];if(!first)throw Error('Unknown journal range');
 const args=['usn','readjournal','E:','minver=2','maxver=3',`startusn=${first}`,'csv'],hash=createHash('sha256');let bytes=0,decoder,carry='',header,index,rows=0,metadataLines=0,problem,stderrBytes=0,stderrErrorCode,records=[],recordBytes=0,firstRecordTimeStamp,lastRecordTimeStamp;
 const child=spawn('C:/Windows/System32/fsutil.exe',args,{stdio:['ignore','pipe','pipe'],windowsHide:true});
 const stop=reason=>{if(!problem)problem=reason;child.kill();};
 function line(text){
  if(!text.trim())return;
  if(!header){let fields;try{fields=csvFields(text.replace(/^\uFEFF/,''));}catch{stop('INVALID_HEADER_FORMAT');return;}const names=fields.map(normalize),matches=names.map((x,i)=>x==='filename'?i:-1).filter(i=>i>=0);
   if(matches.length===1&&names.includes('usn')&&new Set(names).size===names.length){try{validateHeader(fields);}catch{stop('UNRECOGNIZED_NATIVE_HEADER');return;}header=fields;index=matches[0];return;}if(++metadataLines>=20)stop('UNKNOWN_CSV_HEADER');return;}
  if(/^(Next Usn|Usn Journal ID)\s*:/i.test(text.trim()))return;
  let fields;try{fields=versionedFields(header,text);}catch{stop('INVALID_CSV_ROW');return;}if(fields.length!==header.length){stop('COLUMN_COUNT_MISMATCH');return;}rows++;if(firstRecordTimeStamp===undefined)firstRecordTimeStamp=fields[5];lastRecordTimeStamp=fields[5];
  if(allowed.has(fields[index])){const item=Object.fromEntries(header.map((key,i)=>[key,fields[i]]));recordBytes+=Buffer.byteLength(JSON.stringify(item));if(records.length>=4096||recordBytes>2*1024*1024){stop('MATCH_OUTPUT_LIMIT');return;}records.push(item);}
 }
 const timer=setTimeout(()=>stop('READ_DEADLINE_30000MS'),30000);
 child.stdout.on('data',chunk=>{if(problem)return;bytes+=chunk.length;hash.update(chunk);if(bytes>128*1024*1024){stop('RAW_TEXT_LIMIT_128MIB');return;}if(!decoder)decoder=new StringDecoder(chunk.subarray(0,200).includes(0)?'utf16le':'utf8');carry+=decoder.write(chunk);if(carry.length>1024*1024&&!carry.includes('\n')){stop('CSV_LINE_LIMIT');return;}let split;while(!problem&&(split=carry.indexOf('\n'))>=0){line(carry.slice(0,split).replace(/\r$/,''));carry=carry.slice(split+1);}if(carry.length>1024*1024)stop('CSV_LINE_LIMIT');});
 child.stderr.on('data',chunk=>{stderrBytes+=chunk.length;const match=chunk.toString().match(/Error\s+(\d+)/i);if(match)stderrErrorCode=Number(match[1]);});
 const exit=await new Promise(resolve=>{child.once('error',error=>{problem='SPAWN_'+String(error.code);resolve({code:null,signal:null});});child.once('close',(code,signal)=>resolve({code,signal}));});clearTimeout(timer);
 if(!problem&&decoder){carry+=decoder.end();if(carry.trim())line(carry.replace(/\r$/,''));}if(!header&&!problem)problem='NO_CSV_HEADER';if(exit.code!==0&&!problem)problem='NATIVE_EXIT_'+exit.code;
 result={status:problem?'READ_FAILED_OR_INCOMPLETE':'READ_COMPLETE',at:new Date().toISOString(),query,args,rawBytes:bytes,rawSha256:hash.digest('hex'),header,matches:records,rowsProcessed:rows,firstRecordTimeStamp,lastRecordTimeStamp,problem,nativeExit:exit,stderrBytes,stderrErrorCode,limits:{queryMs:5000,readMs:30000,rawTextBytes:128*1024*1024,lineChars:1024*1024,matchBytes:2*1024*1024,matches:4096},limitation:'Streaming read of existing journal only; exact two-name allowlist. Unknown/partial formats remain incomplete. Missing records/rollover are not absence and USN is not COMMIT-return/durability evidence.'};
}catch(error){result={status:'READ_FAILED_OR_INCOMPLETE',at:new Date().toISOString(),error:String(error)};}
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});if(result.status!=='READ_COMPLETE')process.exitCode=1;
