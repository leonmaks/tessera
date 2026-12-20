import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=relative(process.cwd(),dirname(fileURLToPath(import.meta.url))).replaceAll('\\','/');
const active='openspec/changes/fix-compact-table-view-wheel';
const control='docs/phase-control/CURRENT_PHASE.md';
const implementation=[
 'apps/web/src/rich-table-view-overlay.tsx',
 'tests/desktop/compact-table-view-wheel.spec.ts',
 'tests/bdd/features/compact-table-view-wheel.feature',
 'tests/bdd/steps/compact-table-view-wheel.steps.ts',
];
const processPaths=[control,'openspec/specs/editor-ui/spec.md'];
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
 const model='GPT-6 (Codex frontier family; gpt-6.2-sol)';
 const proposed=[
  '# Compact table wheel repair',
  'ACTIVE_CHANGE: fix-compact-table-view-wheel','ACTIVE_PHASE: 07','PHASE_STATUS: PLANNING',
  'BASE_COMMIT: '+head,'IMPLEMENTATION_MODEL: '+model,'TEST_FIX_MODEL: '+model,'REVIEW_MODEL: '+model,
  'PRE_IMPLEMENTATION_GATE: '+root+'/pre-implementation-gate.json',
  'POST_IMPLEMENTATION_GATE: '+root+'/post-implementation-gate.json','NEXT_PHASE_ALLOWED: false','ARCHIVE_ALLOWED: false',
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
