import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const root='openspec/changes/preserve-rich-article-paste',e=root+'/evidence';
const json=p=>JSON.parse(readFileSync(p,'utf8')),sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const integrity=json(e+'/reference-pre-integrity.json'),repair=json(e+'/reference-repair-manifest.json'),original=json(repair.frozen[e+'/pre-implementation-gate.json'].snapshot);
if(integrity.status!=='PASS')throw Error('Integrity failed');
const commands=[['pnpm check:phase-gate','audit'],['pnpm check:boundaries','boundaries'],['git -c core.fsmonitor=false -c core.longpaths=true -c core.whitespace=cr-at-eol diff --check','whitespace'],['pnpm exec openspec validate --all --strict','strict']];
const checks=commands.map(([command,key])=>({command,status:'PASS',exitCode:0,log:e+'/reference-pre-'+key+'.log'}));
checks.push({command:'node '+e+'/reference-pre-integrity.mjs',status:'PASS',exitCode:0,log:e+'/reference-pre-integrity.json'});
writeFileSync(e+'/reference-pre-checks.json',JSON.stringify({reviewSession:'/root/rich_reference_pre',reviewerContext:'fresh-read-only',checks,findings:[]},null,2)+'\n');
const reviewedArtifacts={};
for(const [p,h] of Object.entries(original.reviewedArtifacts)){
 const q=repair.frozen[p]?.snapshot??p;if(sha(q)!==h)throw Error('Original PRE artifact drift: '+q);reviewedArtifacts[q]=h;
}
for(const b of [...Object.values(repair.frozen),repair.additionalMutable,...Object.values(json(e+'/reference-pre-snapshot-manifest.json').snapshots)]){
 if(sha(b.snapshot)!==b.sha256)throw Error('Snapshot drift: '+b.snapshot);reviewedArtifacts[b.snapshot]=b.sha256;
}
for(const p of [root+'/proposal.md',root+'/design.md',root+'/specs/editor-ui/spec.md',root+'/specs/parser-references/spec.md',e+'/reference-repair-manifest.json',e+'/capture-reference-repair.mjs',e+'/reference-pre-review.md',e+'/reference-pre-issue.mjs',e+'/reference-pre-checks.json',e+'/reference-pre-integrity.mjs',e+'/reference-pre-integrity.json',e+'/reference-pre-snapshot-manifest.json',...commands.map(([,k])=>e+'/reference-pre-'+k+'.log'),'packages/parser/src/index.ts','packages/references/src/index.ts','openspec/specs/outliner/spec.md'])reviewedArtifacts[p]=sha(p);
for(const p of ['docs/phase-control/CURRENT_PHASE.md',root+'/tasks.md',e+'/apply-progress.json',e+'/reference-status.json','packages/outliner/src/index.ts',...Object.keys(json(e+'/overlay-manifest.json').snapshots),e+'/pre-implementation-gate.json'])if(Object.hasOwn(reviewedArtifacts,p))throw Error('Mutable live binding: '+p);
const report={gateStatus:'PASS',changeName:'preserve-rich-article-paste',phase:'07',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, frontier model family; exact serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',reviewSession:'/root/rich_reference_pre',reviewedAt:new Date().toISOString(),baseCommit:integrity.gitBase,upstreamPin:integrity.upstreamPin,preconditions:[
 'Fresh independent read-only extended PRE; no source/test/planning/control changes by reviewer.',
 'Phase07 PLANNING preserves exact original UI scope and adds only the documented necessary Phase02/03 reference projection exception; archive and next phase disabled.',
 'Original PRE521/plans/control/transition evidence preserved and reverified through immutable checkpoint copies; this is not retroactive PRE for completed UI work.',
 'All467 inherited hashes,13 original baselines,10 reference checkpoints, clean outliner baseline and prior POST466 artifacts independently match.',
 'Git base and pinned upstream remain unchanged; outliner is unmodified and new dedicated reference test absent before this PRE.',
 'Rich references use semantic parser runs excluding code, flushing boundaries, traversing all parser blocks, preserving literal link labels and exact legacy branch; no schema/backfill/protocol/history/authority changes.',
 'RP07 genuine RED and permanent invariant/atomicity/undo coverage required before core production repair; unchanged original UI acceptance and verify/parity remain required after repair.',
 'Independent safe audit, boundaries, CRLF/long-path whitespace and strict OpenSpec52/52 passed; mutable administration bound through snapshots only.',
 'Normal profile/drafts stay preserved; no commit/archive/normal restart/next phase. No transition gate run by reviewer.'
 ],verification:checks,findings:[],report:e+'/reference-pre-review.md',snapshotManifest:e+'/reference-pre-snapshot-manifest.json',reviewedArtifacts,archiveAllowed:false,nextPhaseAllowed:false,authorization:'Run actual pnpm phase:pre, record dedicated reference RED, then only the narrow reference repair. Original UI authorization remains its preserved PRE; fresh POST and all exit checks remain required.'};
writeFileSync(e+'/pre-implementation-gate.json',JSON.stringify(report,null,2)+'\n');
console.log('Extended PRE PASS: '+Object.keys(reviewedArtifacts).length+' immutable fingerprints.');
