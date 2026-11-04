import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const change='unify-block-move-shortcuts',root=`openspec/changes/${change}/evidence`,control='docs/phase-control/CURRENT_PHASE.md';
const mutable=['apps/web/src/block-actions.ts','apps/web/src/main.tsx','tests/unit/block-actions.test.ts','tests/e2e/block-actions-menu.spec.ts','tests/e2e/block-structure-keys.spec.ts','tests/e2e/editor-menu.spec.ts'];
const git=args=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8'});
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const paths=[...new Set([git(['diff','--name-only','-z']),git(['diff','--cached','--name-only','-z']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(s=>s.split('\0').filter(Boolean)))].filter(p=>!p.startsWith(`openspec/changes/${change}/`));
const readonly=Object.fromEntries(paths.filter(p=>p!==control&&!mutable.includes(p)).sort().map(p=>[p,sha(p)]));
writeFileSync(root+'/inherited-readonly-manifest.json',JSON.stringify(readonly,null,2));
const snapshots={};for(const path of [control,...mutable]){const copy=root+'/overlay-snapshots/'+path;mkdirSync(dirname(copy),{recursive:true});copyFileSync(path,copy);snapshots[path]={snapshot:copy,sha256:sha(copy)};}
writeFileSync(root+'/overlay-manifest.json',JSON.stringify({gitBase:git(['rev-parse','HEAD']).trim(),snapshots},null,2));
const prior=JSON.parse(readFileSync('openspec/changes/add-block-reorder-actions/evidence/post-implementation-gate.json','utf8'));
const mismatches=Object.entries(prior.reviewedArtifacts).filter(([p,h])=>sha(p)!==h).map(([p])=>p);
writeFileSync(root+'/prior-post-integrity.json',JSON.stringify({count:Object.keys(prior.reviewedArtifacts).length,mismatches},null,2));
if(mismatches.length)throw new Error('Prior POST fingerprints differ');
console.log(`Frozen ${paths.length} inherited paths, ${Object.keys(readonly).length} read-only hashes, ${Object.keys(snapshots).length} overlay snapshots; prior POST ${Object.keys(prior.reviewedArtifacts).length} hashes valid.`);
