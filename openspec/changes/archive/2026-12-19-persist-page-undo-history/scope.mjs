import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=relative(process.cwd(),dirname(fileURLToPath(import.meta.url))).replaceAll('\\','/');
const active='openspec/changes/persist-page-undo-history';
const control='docs/phase-control/CURRENT_PHASE.md';
const implementation=[
 'packages/graph-db/src/contracts.ts',
 'packages/graph-db/src/sqlite-graph-core.ts',
 'packages/graph-worker/src/portable-editor-runtime.ts',
 'packages/outliner/src/index.ts',
 'docs/ARCHITECTURE.md',
 'tests/contracts/persistent-editor-history.test.ts',
 'tests/desktop/persistent-editor-history.spec.ts',
 'tests/desktop/rich-table-view-overlay.spec.ts',
 'tests/unit/editor-worker.test.ts',
 'tests/e2e/basic-journal-blocks.spec.ts',
];
const processPaths=[control,'openspec/specs/editor-ui/spec.md','openspec/specs/outliner-composition/spec.md'];
const git=args=>execFileSync('git',['-c','core.longpaths=true','-c','core.fsmonitor=false','-c','core.safecrlf=false',...args],{encoding:'utf8',maxBuffer:64*1024*1024});
const head=git(['rev-parse','HEAD']).trim();
const paths=[...new Set([
 ['diff','--name-only','-z',head,'HEAD','--'],['diff','--cached','--name-only','-z','--'],
 ['diff','--name-only','-z','--'],['ls-files','--others','--exclude-standard','-z'],
].flatMap(args=>git(args).split('\0').filter(Boolean)))].sort();
const owned=path=>path.startsWith(root+'/')||path.startsWith(active+'/')||implementation.includes(path)||processPaths.includes(path);
const digest=path=>existsSync(path)?createHash('sha256').update(readFileSync(path)).digest('hex'):null;
const ledger=resolve(root,'scope-inventory.json');
if(process.argv.includes('--capture')){
 assert.equal(root,active);
 assert(!existsSync(ledger));
 const inherited=paths.filter(path=>!owned(path));
 const entries=Object.fromEntries(inherited.map(path=>[path,digest(path)]));
 const original=Object.fromEntries([...implementation,...processPaths,'upstream/baseline.json'].map(path=>[path,digest(path)]));
 const model='GPT-6 (Codex frontier family)';
 const proposed=[
  '# Persistent page undo history',
  'ACTIVE_CHANGE: persist-page-undo-history','ACTIVE_PHASE: 02','PHASE_STATUS: PLANNING',
  'BASE_COMMIT: '+head,'IMPLEMENTATION_MODEL: '+model,'TEST_FIX_MODEL: '+model,'REVIEW_MODEL: '+model,
  'PRE_IMPLEMENTATION_GATE: '+root+'/evidence/pre-implementation-gate.json',
  'POST_IMPLEMENTATION_GATE: '+root+'/evidence/post-implementation-gate.json','NEXT_PHASE_ALLOWED: false','ARCHIVE_ALLOWED: false',
  'IMPLEMENTATION_SCOPE:',...implementation.map(path=>'- '+path),'PROCESS_CONTROL_SCOPE:',
  ...[root+'/**',...processPaths,...inherited].map(path=>'- '+path),
 ].join('\n')+'\n';
 writeFileSync(resolve(root,'proposed-control.md'),proposed);
 writeFileSync(ledger,JSON.stringify({head,implementation,processPaths,original,entries})+'\n');
 console.log(JSON.stringify({status:'CAPTURED',head,inherited:inherited.length,implementation}));
}else{
 const frozen=JSON.parse(readFileSync(ledger,'utf8'));
 assert.equal(head,frozen.head);
 assert.equal(digest('upstream/baseline.json'),frozen.original['upstream/baseline.json']);
 for(const path of paths)assert(owned(path)||Object.hasOwn(frozen.entries,path),path);
 for(const [path,fingerprint] of Object.entries(frozen.entries))assert.equal(digest(path),fingerprint,path);
 console.log(JSON.stringify({status:'PASS',head,inheritedUnchanged:Object.keys(frozen.entries).length,implementation}));
}
