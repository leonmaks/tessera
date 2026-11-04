import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const r='openspec/changes/add-keyboard-shortcuts-dialog',e=r+'/evidence',control='docs/phase-control/CURRENT_PHASE.md';
const mutable=['apps/web/src/main.tsx','apps/web/src/style.css'];
const git=args=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8'});
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const prior=JSON.parse(readFileSync('openspec/changes/preserve-rich-article-paste/evidence/post-implementation-gate.json','utf8'));
for(const [p,h]of Object.entries(prior.reviewedArtifacts))if(sha(p)!==h)throw Error('Preceding POST drift:'+p);
const paths=[...new Set([git(['diff','--name-only','-z']),git(['diff','--cached','--name-only','-z']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(s=>s.split('\0').filter(Boolean)))].filter(p=>!p.startsWith(r+'/'));
const readonly=Object.fromEntries(paths.filter(p=>p!==control&&!mutable.includes(p)).sort().map(p=>[p,sha(p)]));
writeFileSync(e+'/inherited-readonly-manifest.json',JSON.stringify(readonly,null,2));
const snapshots={};for(const p of [control,...mutable]){const q=e+'/baseline/'+p;mkdirSync(dirname(q),{recursive:true});copyFileSync(p,q);snapshots[p]={snapshot:q,sha256:sha(q)};}
writeFileSync(e+'/overlay-manifest.json',JSON.stringify({gitBase:git(['rev-parse','HEAD']).trim(),snapshots,priorPostCount:Object.keys(prior.reviewedArtifacts).length},null,2));
const scope=['apps/web/src/main.tsx','apps/web/src/style.css','apps/web/src/keyboard-shortcuts.ts','apps/web/src/keyboard-shortcuts-dialog.tsx','tests/unit/keyboard-shortcuts.test.ts','tests/property/keyboard-shortcuts.test.ts','tests/e2e/keyboard-shortcuts.spec.ts','tests/bdd/features/keyboard-shortcuts.feature','tests/bdd/steps/keyboard-shortcuts.steps.ts'];
writeFileSync(control,`# Phase07 keyboard shortcut help\nACTIVE_CHANGE: add-keyboard-shortcuts-dialog\nACTIVE_PHASE: 07\nPHASE_STATUS: PLANNING\nBASE_COMMIT: ${git(['rev-parse','HEAD']).trim()}\nIMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)\nTEST_FIX_MODEL: GPT-6 (Codex, frontier model family)\nREVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)\nPRE_IMPLEMENTATION_GATE: ${e}/pre-implementation-gate.json\nPOST_IMPLEMENTATION_GATE: ${e}/post-implementation-gate.json\nNEXT_PHASE_ALLOWED: false\nARCHIVE_ALLOWED: false\n\nIMPLEMENTATION_SCOPE:\n${scope.map(p=>'- '+p).join('\n')}\nPROCESS_CONTROL_SCOPE:\n- ${control}\n- ${r}/**\n# Inherited overlay admitted read-only; fingerprints freeze it.\n${Object.keys(readonly).map(p=>'- '+p).join('\n')}\n`);
console.log(`Frozen${Object.keys(readonly).length} inherited paths,3baseline copies; priorPOST${Object.keys(prior.reviewedArtifacts).length} valid.`);
