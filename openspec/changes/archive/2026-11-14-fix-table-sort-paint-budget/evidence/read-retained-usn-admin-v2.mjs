// Only existing journal reads; requires normal Windows administrator consent.
import fs from'node:fs';import{exactUsnRecords}from'./usn-exact-csv.mjs';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';
const output='openspec/changes/fix-table-sort-paint-budget/evidence/page-create-usn-admin-v2.json';
if(fs.existsSync(output))throw Error('Administrative read already recorded');
const decode=raw=>raw.subarray(0,200).includes(0)?raw.toString('utf16le'):raw.toString('utf8'),target='editor-e2e-1794649002640.sqlite';let record;
try{
 const query=decode(execFileSync('C:/Windows/System32/fsutil.exe',['usn','queryjournal','E:'],{timeout:5000,maxBuffer:1024*1024,windowsHide:true}));
 const first=query.match(/^First Usn\s*:\s*(0x[0-9a-f]+)/im)?.[1];if(!first)throw Error('Cannot establish retained USN range');
 const args=['usn','readjournal','E:',`startusn=${first}`,'csv'],raw=execFileSync('C:/Windows/System32/fsutil.exe',args,{timeout:20000,maxBuffer:64*1024*1024,windowsHide:true}),parsed=exactUsnRecords(decode(raw));
 record={status:'READ_COMPLETE',at:new Date().toISOString(),kind:'existing historical NTFS records only',query,args,rawBytes:raw.length,rawSha256:createHash('sha256').update(raw).digest('hex'),header:parsed.header,target,matches:parsed.records,limitation:'Only target filename records retained. No matching record does not prove absence of historical events; journal may have rolled over. USN records do not timestamp SQLite COMMIT return or physical flush completion.'};
}catch(error){let partial;try{partial=exactUsnRecords(decode(error.stdout??Buffer.alloc(0)));}catch{}record={status:'READ_FAILED_OR_INCOMPLETE',at:new Date().toISOString(),error:String(error),target,targetRowsInPartialOutput:partial?.records??[],partialFormatRecognized:!!partial};}
fs.writeFileSync(output,JSON.stringify(record,null,2)+'\n',{flag:'wx'});if(record.status!=='READ_COMPLETE')process.exitCode=1;
