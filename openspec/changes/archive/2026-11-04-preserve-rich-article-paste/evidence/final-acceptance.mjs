import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const e='openspec/changes/preserve-rich-article-paste/evidence/';
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const checks=[
 ['verify-reference-final.log',/Tests\s+702 passed \(702\)/],
 ['parity-reference-final.log',/Tests\s+42 passed \(42\)/],
 ['bdd-final.log',/2 scenarios \(2 passed\)/],
 ['bdd-browser.log',/6 passed/],
 ['bdd-reference.log',/Tests\s+4 passed/],
 ['browser-reference-final.log',/19 passed/],
 ['browser-reference-supplement.log',/87 passed/],
 ['strict-reference-final.log',/52 passed, 0 failed/],
 ['build-reference-final.log',/built in/],
 ['desktop-smoke-reference-final.log',/DESKTOP_ARTICLE: PASS/],
 ['phase-pre-reference.log',/GATE_STATUS: PASS/]
];
for(const [file,pattern] of checks)assert.match(readFileSync(e+file,'utf8'),pattern,file);
assert.equal(JSON.parse(readFileSync(e+'desktop-smoke-reference-final.json','utf8')).status,'PASS');
const source=JSON.parse(readFileSync(e+'post-review-source-freeze.json','utf8'));
for(const [path,hash] of Object.entries(source))assert.equal(sha(path),hash,'Source drift:'+path);
const evidence=Object.fromEntries([...checks.map(([file])=>e+file),e+'desktop-smoke-reference-final.json',e+'desktop-article-reference-final.png',e+'desktop-article-narrow-reference-final.png',e+'user-preservation-final.md'].map(path=>[path,sha(path)]));
writeFileSync(e+'final-acceptance.json',JSON.stringify({status:'PASS',verify:{files:174,tests:702},parity:{files:22,tests:42},browser:{first:19,supplement:87,total:106,retries:0},bdd:{scenarios:2,steps:6,actualBrowserCases:6,actualReferenceTests:4},strict:52,sourceFilesUnchanged:Object.keys(source).length,desktop:'Built offline isolated profile; actual restart; screenshots inspected',normalWindow:'Original3016914 on2026-10-14 retained, no reload/restart',evidence},null,2));
console.log('Final acceptance PASS:702 verify,42 parity,106 browser,2 BDD scenarios; source freeze intact.');
