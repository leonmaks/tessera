import {readFileSync,writeFileSync,mkdirSync,unlinkSync} from 'node:fs';
const d='openspec/changes/make-verify-self-contained/';mkdirSync(d+'evidence',{recursive:true});
let s=readFileSync(d+'integrity-template.tmp','utf8').replaceAll('upgrade-electron-45-3-2','make-verify-self-contained');
s=s.replace(/const owned=\[[^;]+;/,"const owned=['package.json','scripts/verify.mjs','tests/unit/verify-runner.test.ts','tests/bdd/features/verify-runner.feature','tests/bdd/steps/verify-runner.steps.ts','docs/phase-control/CURRENT_PHASE.md'];");
writeFileSync(d+'evidence/integrity.mjs',s);unlinkSync(d+'integrity-template.tmp');
