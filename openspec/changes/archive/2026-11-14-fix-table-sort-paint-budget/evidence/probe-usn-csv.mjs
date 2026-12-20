import assert from'node:assert/strict';import{exactUsnRecords,csvFields}from'./usn-exact-csv.mjs';
const target='editor-e2e-1794649002640.sqlite',text=['Usn,File name,Reason',`1,${target},close`,`2,${target}-journal,delete`,`3,${target}-wal,close`,`4,other-${target},close`,'5,"name,with,commas",close'].join('\n');
assert.deepEqual(exactUsnRecords(text).records.map(x=>x['File name']),[target,target+'-journal']);
assert.deepEqual(csvFields('"one,""two""",three'),['one,"two"','three']);
for(const invalid of ['Filename,Reason\nx,y','Usn,Name,Reason\n1,x,y','Usn,File name\n1,"unclosed','Usn,File name\n1,x,extra'])assert.throws(()=>exactUsnRecords(invalid));
console.log('PASS exact two-name allowlist; quoted CSV; unknown/malformed format rejected');
