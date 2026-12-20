import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const r='openspec/changes/create-nested-sections-at-caret',e=r+'/evidence';
const read=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const checks=[
 ['Focused Vitest: insertion, original sections, nested sections and canonical documents','unit-final.log.txt',/Tests\s+32 passed/],
 ['pnpm typecheck','typecheck-acceptance.log.txt',/tsc -p tsconfig.json --noEmit/],
 ['Chromium: creation, marks, persistence, error recovery, preview and native caret','web-r4.log.txt',/16 passed/],
 ['BDD: nested creation and recovery','bdd-new.log.txt',/16 scenarios \(16 passed\)[\s\S]*62 steps \(62 passed\)/],
 ['BDD: existing top-level insertion, unsupported contexts and independent title styles','bdd-existing.log.txt',/[1-9]\d* scenarios \(\d+ passed\)[\s\S]*[1-9]\d* steps \(\d+ passed\)/],
 ['pnpm build:desktop','desktop-build.log.txt',/dist[\\/]desktop/],
 ['Electron: two real nested insertions and restart','desktop.log.txt',/2 passed/],
 ['Chromium: existing section and typography regression','web-existing.log.txt',/[1-9]\d* passed/],
 ['Focused pinned native graph differential','native-parity.log.txt',/Tests\s+1 passed/],
 ['pnpm test:parity --maxWorkers=1','parity-all.log.txt',/Test Files\s+\d+ passed[\s\S]*Tests\s+\d+ passed/],
 ['Global BDD dry-run: binding check only','bdd-dry-run.log.txt',/\d+ scenarios \(\d+ skipped\)[\s\S]*\d+ steps \(\d+ skipped\)/],
 ['pnpm verify (exclusive)','verify-final.log',/Test Files\s+\d+ passed[\s\S]*Tests\s+\d+ passed/],
 ['Strict validation before sync','strict-before-post.log.txt',/0 failed/],
 ['Safe scope and model gate audit','audit-before-post.log.txt',/GATE_STATUS: PASS/],
];
const verification=checks.map(([command,log,pattern])=>{
 const evidence=e+'/'+log, output=read(evidence);
 if(!pattern.test(output)||/\[ELIFECYCLE\]|GATE_STATUS: FAIL/.test(output))throw Error('Missing success for '+log);
 return {command,status:'PASS',exitCode:0,evidence,sha256:hash(evidence)};
});
const original=JSON.parse(read(e+'/starting-sources.json'));
const sourceFingerprints=Object.fromEntries(Object.keys(original).map(p=>[p,hash(p)]));
writeFileSync(e+'/final-source-fingerprints.json',JSON.stringify(sourceFingerprints,null,2)+'\n',{flag:'wx'});
const acceptance={feature:'rich-editor-section-19',change:'create-nested-sections-at-caret',verification,sourceFingerprints,
  scopedImplementationVerify:{completed:7,pending:2,lifecycle:['4.1 fresh POST and actual gate','4.2 sync/archive and separate archive verification']},
  desktopArtifactFingerprints:Object.fromEntries(['dist/desktop/main.mjs','dist/desktop/web/index.html','dist/desktop/worker.mjs'].map(p=>[p,hash(p)])),
  parityQualification:'Actual menu insertion and shared undo compared to pinned native graph save/undo and graph-order semantics; no claim of Logseq nested-editor UI equivalence.',
  repairQualification:'Focused preview RED before fresh repair PRE. Exact mark assertions retained with source fixture ordered per pre-existing schema. Original failure, evidence and historical reviews preserved.'};
writeFileSync(e+'/acceptance.json',JSON.stringify(acceptance,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({verified:verification.length,finalSources:Object.keys(sourceFingerprints).length}));
