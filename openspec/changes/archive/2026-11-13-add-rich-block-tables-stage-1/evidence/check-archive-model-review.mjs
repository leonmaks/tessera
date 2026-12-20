import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {relative,resolve} from 'node:path';
const base=relative(process.cwd(),resolve(fileURLToPath(import.meta.url),'../..')).replaceAll('\\','/');
const read=path=>readFileSync(path,'utf8'),json=path=>JSON.parse(read(path)),hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const relocation=json(`${base}/evidence/archive-relocation.json`),map=path=>path===relocation.oldRoot?relocation.newRoot:path.startsWith(relocation.oldRoot+'/')?relocation.newRoot+path.slice(relocation.oldRoot.length):path;
if(base!==relocation.newRoot)throw Error('Unexpected archive root');
const manifest=json(`${base}/evidence/model-gate-repair-manifest.json`);let verified=0;
for(const[source,item]of Object.entries(manifest)){
 if(hash(map(item.snapshot))!==item.sha256)throw Error(`Supplementary snapshot drift: ${source}`);
 if(source!=='docs/phase-control/CURRENT_PHASE.md'&&hash(map(source))!==item.sha256)throw Error(`Supplementary historical input drift: ${source}`);
 if(source==='docs/phase-control/CURRENT_PHASE.md'&&(!read(map(item.snapshot)).includes('PHASE_STATUS: VERIFICATION')||!read(map(item.snapshot)).includes('ARCHIVE_ALLOWED: false')))throw Error('Invalid pre-transition control snapshot');
 verified++;
}
const post=json(`${base}/evidence/post-implementation-gate.json`),expected=post.reviewedArtifacts[`${relocation.oldRoot}/evidence/model-gate-repair-manifest.json`];
if(expected!==hash(`${base}/evidence/model-gate-repair-manifest.json`)||post.gateStatus!=='PASS'||!post.reviewerModel.includes('gpt-6-astra')||post.reviewerContext!=='fresh-read-only')throw Error('Invalid Astra review provenance');
if(!read(`${base}/evidence/phase-post.txt`).includes('GATE_STATUS: PASS')||!read(`${base}/evidence/phase-post-r7-model-id-fail.txt`).includes('GATE_STATUS: FAIL'))throw Error('Actual POST chronology missing');
const result={result:'PASS',supplementarySnapshots:verified,model:'gpt-6-astra',originalFailedGatePreserved:true,actualReplacementMachinePostPassed:true};
if(!process.argv.includes('--read-only'))writeFileSync(`${base}/evidence/archive-model-review-integrity.json`,JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
