import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const dir='openspec/changes/compact-block-editor-menu',e=dir+'/evidence';
const git=args=>execFileSync('git',['-c','core.fsmonitor=false',...args],{encoding:'utf8',maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']});
const control=readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');
if(existsSync(e+'/inherited-dirty-baseline.json'))throw Error('Baseline already frozen');
writeFileSync(e+'/inherited-control.md',control);
const files=[...new Set([git(['diff','--name-only','-z','HEAD','--']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(s=>s.split('\0').filter(Boolean)))].filter(p=>!p.startsWith(dir+'/'));
const sha=p=>existsSync(p)?createHash('sha256').update(readFileSync(p)).digest('hex'):null;
writeFileSync(e+'/inherited-dirty-baseline.json',JSON.stringify(Object.fromEntries(files.sort().map(p=>[p,sha(p)])),null,2)+'\n');
const production=['apps/web/src/main.tsx','apps/web/src/style.css','apps/web/src/editor-toolbar.tsx','packages/editor-ui/src/rich-table-controls.tsx','packages/editor-ui/src/editor-menu-popover.tsx','packages/editor-ui/src/editor-menu-icons.tsx','packages/editor-ui/src/index.ts'];
const tests=['tests/unit/compact-editor-menu.test.tsx','tests/e2e/compact-editor-menu.spec.ts','tests/bdd/features/compact-editor-menu.feature','tests/bdd/steps/compact-editor-menu.steps.ts','tests/e2e/rich-block-tables.spec.ts','tests/e2e/rich-block-table-views.spec.ts','tests/e2e/rich-typography.spec.ts','tests/e2e/rich-section-insertion.spec.ts','tests/e2e/rich-nested-sections.spec.ts','tests/e2e/rich-editor-section.spec.ts'];
for(const p of production.filter(existsSync)){const target=e+'/baseline/'+p;mkdirSync(target.slice(0,target.lastIndexOf('/')),{recursive:true});writeFileSync(target,readFileSync(p));}
const scope={production,tests,process:[dir+'/**','docs/phase-control/CURRENT_PHASE.md','openspec/specs/editor-ui/spec.md'],inheritedAccountingOnly:files};writeFileSync(e+'/scope.json',JSON.stringify(scope,null,2)+'\n');
const model='GPT-6 (Codex; frontier model family, exact serving variant unavailable)';
writeFileSync('docs/phase-control/CURRENT_PHASE.md',`# Compact block editor menu — separately reviewed Phase07 handoff\nACTIVE_CHANGE: compact-block-editor-menu\nACTIVE_PHASE: 07\nPHASE_STATUS: PLANNING\nBASE_COMMIT: ${git(['rev-parse','HEAD']).trim()}\nIMPLEMENTATION_MODEL: ${model}\nTEST_FIX_MODEL: ${model}\nREVIEW_MODEL: ${model}; fresh read-only reviewer\nPRE_IMPLEMENTATION_GATE: ${e}/pre-implementation-gate.json\nPOST_IMPLEMENTATION_GATE: ${e}/post-implementation-gate.json\nNEXT_PHASE_ALLOWED: false\nARCHIVE_ALLOWED: false\n\nIMPLEMENTATION_SCOPE:\n${[...production,...tests].map(p=>'- '+p).join('\n')}\n\nPROCESS_CONTROL_SCOPE:\n${scope.process.map(p=>'- '+p).join('\n')}\n# Inherited dirty paths: frozen accounting only, never edit authorization.\n${files.map(p=>'- '+p).join('\n')}\n`);
console.log(JSON.stringify({inheritedFiles:files.length,production,tests}));
