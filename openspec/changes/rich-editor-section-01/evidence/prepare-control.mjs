import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const root=process.cwd();
const change='rich-editor-section-01';
const directory=`openspec/changes/${change}/evidence`;
mkdirSync(directory,{recursive:true});
const git=args=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8',maxBuffer:32*1024*1024});
const base=git(['rev-parse','HEAD']).trim();
const production=[
  'packages/editor-ui/src/rich-block-editor.tsx','packages/editor-ui/src/index.ts',
  'packages/editor-ui/src/rich-section-extension.ts','packages/editor-ui/src/rich-section-style.ts',
  'packages/editor-ui/package.json','packages/domain/src/rich-document.ts',
  'apps/web/src/main.tsx','apps/web/src/rich-readonly-view.tsx','apps/web/src/style.css','pnpm-lock.yaml',
  'packages/editor-ui/src/rich-section-extension.test.ts','packages/editor-ui/src/rich-section-style.test.ts',
  'tests/unit/rich-section-style-codec.test.ts','tests/unit/rich-editor-section-save.test.ts',
  'tests/property/rich-editor-section.test.ts','tests/contracts/rich-editor-section.test.ts',
  'tests/parity/rich-editor-section-invariants.test.ts','tests/fixtures/parity/rich-editor-section/**',
  'tests/fixtures/editor/rich-editor-section-01.json','tests/fixtures/editor/rich-editor-section-caret-ack.json',
  'tests/e2e/rich-editor-section.spec.ts','tests/desktop/rich-editor-section.spec.ts',
  'tests/bdd/features/rich-editor-section-01.feature','tests/bdd/steps/rich-editor-section-01.steps.ts',
];
const processScope=[`openspec/changes/${change}/**`,'docs/phase-control/CURRENT_PHASE.md',
  'openspec/specs/editor-ui/spec.md','docs/source-map.md',
  'openspec/changes/archive/2026-11-04-rich-editor-section-01/**'];
const own=file=>[...production,...processScope].some(scope=>scope.endsWith('/**')?file.startsWith(scope.slice(0,-3)+'/'):file===scope);
const files=new Set();
for(const args of [['diff','--name-only','-z',base,'HEAD','--'],['diff','--cached','--name-only','-z','--'],['diff','--name-only','-z','--'],['ls-files','--others','--exclude-standard','-z']]){
  for(const path of git(args).split('\0').filter(Boolean))files.add(path.replaceAll('\\','/'));
}
const inherited=[...files].filter(file=>!own(file)).sort();
const fingerprints={};
for(const file of inherited)fingerprints[file]=existsSync(resolve(root,file))?createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex'):null;
const initial={changeName:change,baseCommit:base,capturedAt:new Date().toISOString(),qualification:'Inherited dirty paths are admitted for accounting only; they are not approved for modification by this change.',fingerprints};
const capture=`${directory}/inherited-dirty-baseline.json`;
if(existsSync(capture))throw new Error('FROZEN_BASELINE_ALREADY_EXISTS');
writeFileSync(capture,JSON.stringify(initial,null,2)+'\n');
const control='docs/phase-control/CURRENT_PHASE.md';
writeFileSync(`${directory}/inherited-control-before-handoff.md`,readFileSync(control));
const text=[
 '# Phase07 rich editor sections and caret-row styles',`ACTIVE_CHANGE: ${change}`,'ACTIVE_PHASE: 07','PHASE_STATUS: PLANNING',
 `BASE_COMMIT: ${base}`,'IMPLEMENTATION_MODEL: GPT-6 (Codex, inherited frontier model family; exact serving variant unavailable)',
 'TEST_FIX_MODEL: GPT-6 (Codex, inherited frontier model family; exact serving variant unavailable)',
 'REVIEW_MODEL: GPT-6 (Codex, fresh read-only inherited frontier model family; exact serving variant unavailable)',
 `PRE_IMPLEMENTATION_GATE: openspec/changes/${change}/evidence/pre-implementation-gate.json`,
 `POST_IMPLEMENTATION_GATE: openspec/changes/${change}/evidence/post-implementation-gate.json`,
 'NEXT_PHASE_ALLOWED: false','ARCHIVE_ALLOWED: false','','IMPLEMENTATION_SCOPE:',...production.map(path=>'- '+path),
 '','PROCESS_CONTROL_SCOPE:',...processScope.map(path=>'- '+path),
 '# Inherited paths are frozen by inherited-dirty-baseline.json; no foreign feature approval.',...inherited.map(path=>'- '+path),'',
 ].join('\n');
writeFileSync(control,text);
console.log(JSON.stringify({changeName:change,baseCommit:base,status:'PLANNING',implementationPaths:production.length,inheritedPaths:inherited.length,existingInherited:inherited.filter(file=>fingerprints[file]!==null).length}));
