import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';

const root='openspec/changes/fix-compact-table-view-wheel';
const read=path=>readFileSync(root+'/'+path);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const receipts={};
for(const [path,count] of [['desktop-r1.json',2],['desktop-retained.json',6],['web-retained.json',5]]){
 const bytes=read(path),report=JSON.parse(bytes);
 assert.equal(report.stats.expected,count,path);
 assert.equal(report.errors.length,0,path);
 for(const field of ['skipped','unexpected','flaky'])assert.equal(report.stats[field],0,path);
 receipts[path]=digest(bytes);
}
for(const [path,expected] of [
 ['bdd.txt',/2 scenarios \(2 passed\)/],['verify.txt',/1046 passed \(1046\)/],
 ['parity.txt',/49 passed \(49\)/],['validate.txt',/31 passed, 0 failed/],
 ['scope-audit.txt',/"status":"PASS".*"inheritedUnchanged":101602/],['phase-pre-r2.txt',/GATE_STATUS: PASS/],
 ['red-desktop.txt',/Expected: 318[\s\S]*Received: 165/],['live-launch.json',/"Responding": true/],
]){
 const bytes=read(path);
 assert.match(bytes.toString('utf8'),expected,path);
 receipts[path]=digest(bytes);
}
const scope=JSON.parse(read('scope-inventory.json'));
const implementation=Object.fromEntries(scope.implementation.map(path=>[path,digest(readFileSync(path))]));
writeFileSync(root+'/verification-manifest.json',JSON.stringify({head:scope.head,receipts,implementation},null,2)+'\n');
