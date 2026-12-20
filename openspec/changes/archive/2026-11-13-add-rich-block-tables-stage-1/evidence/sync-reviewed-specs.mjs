import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='openspec/changes/add-rich-block-tables-stage-1/evidence',read=path=>readFileSync(path,'utf8'),hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const post=JSON.parse(read(`${base}/post-implementation-gate.json`));
if(post.gateStatus!=='PASS'||post.archiveAllowed!==true||!read(`${base}/phase-post.txt`).includes('GATE_STATUS: PASS'))throw Error('Actual independent and machine POST required');
const rules=JSON.parse(read(`${base}/sync-specs-instructions.json`));if(!rules||typeof rules!=='object'||Array.isArray(rules))throw Error('Invalid specs instructions');
const control=read('docs/phase-control/CURRENT_PHASE.md');if(!control.includes('PHASE_STATUS: VERIFICATION')||!control.includes('ARCHIVE_ALLOWED: true')||!control.includes('NEXT_PHASE_ALLOWED: false'))throw Error('Closeout not authorized');
const preview=JSON.parse(read(`${base}/spec-sync-preview/manifest.json`)),requirements=text=>[...text.matchAll(/^### Requirement: (.+)\r?$/gm)].map((match,index,all)=>({name:match[1],text:text.slice(match.index,all[index+1]?.index??text.length)}));
const plans=preview.capabilities.map(item=>{
 const original=read(`${base}/spec-sync-preview/${item.capability}/original.md`),merged=read(`${base}/spec-sync-preview/${item.capability}/merged.md`);
 if(hash(`${base}/spec-sync-preview/${item.capability}/original.md`)!==item.originalSHA256||hash(`${base}/spec-sync-preview/${item.capability}/merged.md`)!==item.mergedSHA256)throw Error('Preview drift');
 if(original.split('\n')[0]!==merged.split('\n')[0]||original.slice(original.indexOf('## Purpose'),original.indexOf('## Requirements'))!==merged.slice(merged.indexOf('## Purpose'),merged.indexOf('## Requirements'))||/^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements\r?$/m.test(merged))throw Error(`Invalid main structure ${item.main}`);
 const touched=new Set(item.changes.map(change=>change.name)),current=requirements(merged);for(const old of requirements(original))if(!touched.has(old.name)&&current.find(candidate=>candidate.name===old.name)?.text.trimEnd()!==old.text.trimEnd())throw Error(`Unrelated requirement changed: ${old.name}`);
 const before=hash(item.main);if(before!==item.originalSHA256&&before!==item.mergedSHA256)throw Error(`Concurrent main-spec edit: ${item.main}`);
 return{...item,before,merged};
});
// Both complete reviewed merges are validated before the first main-spec write.
for(const item of plans){if(item.before!==item.mergedSHA256)writeFileSync(item.main,item.merged);if(hash(item.main)!==item.mergedSHA256)throw Error(`Sync write mismatch ${item.main}`);}
writeFileSync(`${base}/spec-sync-result.json`,JSON.stringify({result:'PASS',rulesSHA256:hash(`${base}/sync-specs-instructions.json`),capabilities:plans.map(({main,before,mergedSHA256,changes})=>({main,before,after:mergedSHA256,changes})),titlePurposeUnchanged:true,unmentionedRequirementsPreserved:true,idempotent:true},null,2));console.log('Synced exact reviewed merges for editor-ui and import-export.');
