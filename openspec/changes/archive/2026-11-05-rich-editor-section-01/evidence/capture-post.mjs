import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const root='openspec/changes/rich-editor-section-01',e=`${root}/evidence`;
const acceptance=JSON.parse(readFileSync(`${e}/acceptance-before-post.json`,'utf8'));
const files=[
 ...Object.keys(acceptance.sourceFingerprints),
 ...['.openspec.yaml','proposal.md','design.md','tasks.md','tdd.md','specs/editor-ui/spec.md','bdd/rich-editor-section-01.feature'].map(p=>`${root}/${p}`),
 'AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md','docs/phase-control/CURRENT_PHASE.md','docs/source-map.md','upstream/baseline.json','openspec/specs/editor-ui/spec.md',
 ...['acceptance-before-post.json','openspec-verification.md','pre-implementation-gate.json','pre-implementation-gate-r2.json','pre-r2-manifest.json','pre-r3-manifest.json','inherited-dirty-baseline.json','inherited-longpaths-supplement.json','integrity-final.json','integrity-initial-head-check.json','external-checkpoint.md','process-repair-r3.md','verify-environment-repair.md','desktop-root-cause.md','native-runtime-feasibility.md','java21-package.json','first-red-summary.json'].map(p=>`${e}/${p}`),
 ...acceptance.verification.map(v=>v.evidence),
 ...['focused-first-red.log','commands-red.log','paste-boundary-red.log','dirty-undo-red-r2.log','a11y-red.log','unmappable-row-red.log','native-undo-feasibility-r3.log','section-narrow-editor.jpg'].map(p=>`${e}/${p}`)
];
const manifest={};
for(const source of new Set(files)){
 if(!existsSync(source))throw Error(`Missing ${source}`);
 const short=source.startsWith(root+'/')?'change/'+source.slice(root.length+1):source;
 const snapshotPath=`${e}/post-review-snapshots/${short}${source.endsWith('.log')?'.txt':''}`;
 if(existsSync(snapshotPath))throw Error(`Refuse overwrite ${snapshotPath}`);
 mkdirSync(dirname(snapshotPath),{recursive:true});copyFileSync(source,snapshotPath);
 const sha256=createHash('sha256').update(readFileSync(snapshotPath)).digest('hex');
 manifest[snapshotPath]={source,sha256};
}
writeFileSync(`${e}/post-review-manifest.json`,JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({snapshots:Object.keys(manifest).length,status:'CAPTURED'}));
