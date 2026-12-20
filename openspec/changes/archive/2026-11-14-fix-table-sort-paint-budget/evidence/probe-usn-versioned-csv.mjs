import assert from'node:assert/strict';import{versionedFields,validateHeader}from'./usn-versioned-csv.mjs';
const header=['Usn','File name','File name length','Reason #','Reason','Time stamp','File attributes #','File attributes','File ID','Parent file ID','Source info #','Source info','Security ID','Major version','Minor version','Record length','Number of extents','Remaining extents','Extent','Offset','Length'];
validateHeader(header);const base=['1','editor-e2e-1794649002640.sqlite','72','0','Close','2026','0','Archive','id','parent','0','0','1','2','0','136'];
assert.equal(versionedFields(header,base.join(',')).length,21);assert.equal(versionedFields(header,base.join(',')+',,,,,').length,21);
for(const line of [base.slice(0,15).join(','),[...base.slice(0,13),'4','0','136'].join(','),base.join(',')+',1'])assert.throws(()=>versionedFields(header,line));
assert.throws(()=>validateHeader(['Usn','File name']));console.log('PASS native known header, version2 trailing unused extent columns, rejects missing/version4/nonempty extents');
