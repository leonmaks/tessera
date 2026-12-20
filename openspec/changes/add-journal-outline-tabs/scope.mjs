import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=relative(process.cwd(),dirname(fileURLToPath(import.meta.url))).replaceAll('\\','/');
const active='openspec/changes/add-journal-outline-tabs';
const control='docs/phase-control/CURRENT_PHASE.md';
const implementation='apps/web/src/main.tsx apps/web/src/basic-block-view.tsx apps/web/src/basic-block-metadata.tsx apps/web/src/block-actions-menu.tsx apps/web/src/journal-outline.ts apps/web/src/journal-tabs.tsx apps/web/src/journal-gutter.tsx apps/web/src/style.css apps/web/src/journal-outline.css apps/web/src/basic-block-presentation.ts tests/unit/journal-outline.test.ts tests/unit/block-control-panel.test.tsx tests/unit/basic-block-view.test.tsx tests/unit/block-actions-menu.test.tsx tests/parity/journal-outline.test.ts tests/e2e/journal-outline-tabs.spec.ts tests/support/journal-bullet.ts tests/desktop/rich-block-table-views.spec.ts tests/desktop/cross-shell.spec.ts tests/e2e/basic-journal-blocks.spec.ts tests/e2e/block-actions-menu.spec.ts tests/e2e/block-move-shortcuts.spec.ts tests/e2e/block-navigation.spec.ts tests/e2e/block-reorder-actions.spec.ts tests/e2e/journal-appearance-sidebar.spec.ts tests/e2e/journal-block-types.spec.ts tests/e2e/meeting-popover-interactions.spec.ts tests/e2e/meeting-time-corrections.spec.ts tests/e2e/meeting-time-picker.spec.ts tests/e2e/meeting-time-range.spec.ts tests/e2e/time-input-24.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/rich-table-view-panel-space.spec.ts tests/e2e/journal-height-modes.spec.ts tests/e2e/journal-feed-layout.spec.ts tests/e2e/workspace-section-layout.spec.ts tests/e2e/rich-table-view-overlay.spec.ts tests/e2e/block-layout.spec.ts tests/e2e/session-restore.spec.ts tests/e2e/editor-menu-surface.spec.ts tests/bdd/features/basic-journal-blocks.feature tests/bdd/steps/basic-journal-blocks.steps.ts tests/bdd/features/block-actions-menu.feature tests/bdd/steps/block-actions-menu.steps.ts tests/bdd/features/block-control-panel.feature tests/bdd/steps/block-control-panel.steps.ts tests/bdd/features/descendant-marker-alignment.feature tests/bdd/steps/descendant-marker-alignment.steps.ts tests/bdd/features/editor-menu-surface.feature tests/bdd/steps/editor-menu-surface.steps.ts tests/bdd/features/journal-appearance-sidebar.feature tests/bdd/steps/journal-appearance-sidebar.steps.ts tests/bdd/features/journal-block-types.feature tests/bdd/steps/journal-block-types.steps.ts tests/bdd/features/unit-card-journal.feature tests/bdd/steps/unit-card-journal.steps.ts tests/bdd/features/journal-outline-tabs.feature tests/bdd/steps/journal-outline-tabs.steps.ts'.split(' ');
const processPaths=[control,'openspec/specs/editor-ui/spec.md'];
const typographyBaseline=JSON.parse(readFileSync(resolve(root,'evidence/typography-scope-baseline.json'),'utf8'));
const typographyScope=Object.keys(typographyBaseline);
const git=args=>execFileSync('git',['-c','core.longpaths=true','-c','core.fsmonitor=false','-c','core.safecrlf=false',...args],{encoding:'utf8',maxBuffer:64*1024*1024});
const head=git(['rev-parse','HEAD']).trim();
const paths=[...new Set([
 ['diff','--name-only','-z',head,'HEAD','--'],['diff','--cached','--name-only','-z','--'],
 ['diff','--name-only','-z','--'],['ls-files','--others','--exclude-standard','-z'],
].flatMap(args=>git(args).split('\0').filter(Boolean)))].sort();
const owned=path=>path.startsWith(root+'/')||path.startsWith(active+'/')||implementation.includes(path)||processPaths.includes(path)||typographyScope.includes(path);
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
  '# Journal outline and tabs',
  'ACTIVE_CHANGE: add-journal-outline-tabs','ACTIVE_PHASE: 07','PHASE_STATUS: PLANNING',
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
 for(const path of typographyScope){
  if(Object.hasOwn(frozen.entries,path))assert.equal(typographyBaseline[path],frozen.entries[path],path);
  if(process.argv.includes('--typography-pre'))assert.equal(digest(path),typographyBaseline[path],path);
 }
 const inherited=Object.entries(frozen.entries).filter(([path])=>!typographyScope.includes(path));
 for(const [path,fingerprint] of inherited)assert.equal(digest(path),fingerprint,path);
 console.log(JSON.stringify({status:'PASS',head,inheritedUnchanged:inherited.length,implementation:[...implementation,...typographyScope]}));
}

