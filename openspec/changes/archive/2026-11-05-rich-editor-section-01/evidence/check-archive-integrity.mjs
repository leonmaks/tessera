import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const oldRoot='openspec/changes/rich-editor-section-01',newRoot='openspec/changes/archive/2026-11-05-rich-editor-section-01',e=`${newRoot}/evidence`;
const relocate=p=>p.startsWith(oldRoot+'/')?newRoot+p.slice(oldRoot.length):p;
const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const mismatches=[];let immutableSnapshots=0;
function check(path,expected){const actual=existsSync(path)?hash(path):null;if(actual!==expected)mismatches.push({path,expected,actual});}
if(existsSync(oldRoot))mismatches.push({path:oldRoot,reason:'Active root still exists'});
const initial=read(`${e}/inherited-dirty-baseline.json`),supplement=read(`${e}/inherited-longpaths-supplement.json`),inherited={...initial.fingerprints,...supplement.fingerprints};
for(const[p,expected]of Object.entries(inherited))check(p,expected);
for(const revision of ['r2','r3'])for(const[p,item]of Object.entries(read(`${e}/pre-${revision}-manifest.json`).snapshots)){check(relocate(p),item.sha256);immutableSnapshots++;}
for(const name of ['post-review-manifest.json','post-r2-manifest.json','post-r3-manifest.json'])for(const[p,item]of Object.entries(read(`${e}/${name}`))){check(relocate(p),item.sha256);immutableSnapshots++;}
for(const[p,expected]of Object.entries(read(`${e}/post-r2-additional-manifest.json`))){check(relocate(p),expected);immutableSnapshots++;}
const acceptance=read(`${e}/acceptance-shortcut-final.json`);
for(const[p,expected]of Object.entries(acceptance.sourceFingerprints))check(p,expected);
const sync=read(`${e}/sync-result.json`);check('openspec/specs/editor-ui/spec.md',sync.afterSha256);
const tasks=readFileSync(`${newRoot}/tasks.md`,'utf8'),completed=[...tasks.matchAll(/^- \[[xX]\]/gm)].length,pending=[...tasks.matchAll(/^- \[ \]/gm)].length;
if(completed!==20||pending!==0)mismatches.push({reason:'Task closure incomplete',completed,pending});
const control=readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');for(const field of [`ACTIVE_CHANGE: archive/2026-11-05-rich-editor-section-01`,'PHASE_STATUS: HANDOFF_REQUIRED','NEXT_PHASE_ALLOWED: false','ARCHIVE_ALLOWED: false',`BASE_COMMIT: ${initial.baseCommit}`])if(!control.split(/\r?\n/).includes(field))mismatches.push({reason:`Missing closure field ${field}`});
const git=(args,cwd=process.cwd())=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{cwd,encoding:'utf8'}).trim();
const head=git(['rev-parse','HEAD']);let baseIsAncestor=true;try{git(['merge-base','--is-ancestor',initial.baseCommit,head]);}catch{baseIsAncestor=false;mismatches.push({reason:'Original frozen base not ancestor'});}
const upstream=git(['rev-parse','HEAD'],'.reference/logseq');if(upstream!==read('upstream/baseline.json').commit||git(['diff','--name-only','--'],'.reference/logseq'))mismatches.push({reason:'Upstream pin/cleanliness changed'});
const result={status:mismatches.length?'FAIL':'PASS',checkedAt:new Date().toISOString(),baseCommit:initial.baseCommit,observedHead:head,baseIsAncestor,upstreamPin:upstream,inheritedPaths:Object.keys(inherited).length,immutableSnapshots,finalSourceFiles:Object.keys(acceptance.sourceFingerprints).length,completedTasks:completed,pendingTasks:pending,syncedAdded:sync.added.length,syncedModified:sync.modified.length,relocation:{oldRoot,newRoot,qualification:'Historical report/snapshot bytes unchanged. Resolve historical leading old-root paths through this exact prefix map; reports are not rewritten into new approvals.'},mismatches};
writeFileSync(`${e}/archive-integrity.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));if(mismatches.length)process.exitCode=1;
