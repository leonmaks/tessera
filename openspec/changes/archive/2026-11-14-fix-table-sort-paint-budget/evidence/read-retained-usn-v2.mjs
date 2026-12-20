import fs from'node:fs';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';
const e='openspec/changes/fix-table-sort-paint-budget/evidence',base=e+'/page-create-usn-existing-records-v2';
let result;
try{
 const raw=execFileSync('fsutil.exe',['usn','readjournal','E:','startusn=0x0000000356000000','csv'],{timeout:20000,maxBuffer:64*1024*1024,windowsHide:true});
 const text=raw.subarray(0,200).includes(0)?raw.toString('utf16le'):raw.toString('utf8'),lines=text.split(/\r?\n/),matches=lines.filter(line=>line.includes('editor-e2e-1794649002640.sqlite'));
 result={kind:'read-only existing filesystem history, not new test',status:'READ_COMPLETE',at:new Date().toISOString(),arguments:['usn','readjournal','E:','startusn=0x0000000356000000','csv'],timeoutMs:20000,maxBufferBytes:64*1024*1024,rawBytes:raw.length,rawSha256:createHash('sha256').update(raw).digest('hex'),retainedMetadata:lines.slice(0,4),targetFilename:'editor-e2e-1794649002640.sqlite',matches,limitation:'Only target filename rows retained; other filenames deliberately not saved. Missing rows may reflect journal rollover and are not proof that events did not occur. USN timestamps are filesystem-change observations, not measured SQLite COMMIT return or physical flush completion.'};
}catch(error){result={kind:'read-only existing filesystem history',status:'READ_FAILED_OR_INCOMPLETE',at:new Date().toISOString(),error:String(error),stdout:String(error.stdout??'').slice(0,4000),stderr:String(error.stderr??'').slice(0,2000)};}
fs.writeFileSync(base+'.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result,null,2));if(result.status!=='READ_COMPLETE')process.exitCode=1;
