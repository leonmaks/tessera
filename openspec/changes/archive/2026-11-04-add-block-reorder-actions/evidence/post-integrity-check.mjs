import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const e='openspec/changes/add-block-reorder-actions/evidence/';
const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const verify=entries=>Object.entries(entries).flatMap(([path,expected])=>{try{const actual=hash(path);return actual===expected?[]:[{path,expected,actual}];}catch(error){return[{path,error:String(error)}];}});
const inherited=json(e+'inherited-readonly-manifest.json'),overlay=json(e+'overlay-manifest.json'),pre=json(e+'pre-implementation-gate.json');
const overlayHashes=Object.fromEntries(Object.values(overlay.snapshots).map(x=>[x.snapshot,x.sha256]));
const unit='tests/unit/block-actions.test.ts',browser='tests/e2e/block-actions-menu.spec.ts';
const expectedUnit=read(e+'overlay-snapshots/'+unit).replace('expect(BLOCK_ACTIONS).toHaveLength(8)','expect(BLOCK_ACTIONS).toHaveLength(10)').replace('{canIndent:false,canOutdent:false,descendants:1}','{canIndent:false,canOutdent:false,canMoveUp:false,canMoveDown:true,descendants:1}');
const expectedBrowser=read(e+'overlay-snapshots/'+browser).replace("getByRole('menuitem')).toHaveCount(8)","getByRole('menuitem')).toHaveCount(10)").replace("'Alt+Shift+End','Alt+Shift+→'","'Alt+Shift+End','Alt+↓','Alt+↑','Alt+Shift+→'");
const result={
 reviewSession:'2026-10-18-/root/block_reorder_post',
 head:execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true','rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 upstreamCommit:json('upstream/baseline.json').commit,
 inheritedCount:Object.keys(inherited).length,inheritedMismatches:verify(inherited),
 overlaySnapshotCount:Object.keys(overlayHashes).length,overlaySnapshotMismatches:verify(overlayHashes),
 preArtifactCount:Object.keys(pre.reviewedArtifacts).length,preArtifactMismatches:verify(pre.reviewedArtifacts),
 exactMutableTestChecks:{[unit]:read(unit)===expectedUnit,[browser]:read(browser)===expectedBrowser},
 priorPostInterpretation:'Prerequisite POST166 fingerprints are historical before this explicitly authorized extension; five mutable source/test paths must match the approved delta, not their old live hashes. Remaining164 inherited files and six frozen overlay snapshots are verified independently.',
 emptyInheritedEvidence:'Frozen quiet normal-app-launch.log retains its original empty SHA256; it is not used as a nonempty review artifact.'
};
result.status=result.head==='7f9417daae5af705e33eb17386fe169251679c41'&&result.upstreamCommit==='be800f171172c259d4dd942346e4d247a0783738'&&!result.inheritedMismatches.length&&!result.overlaySnapshotMismatches.length&&!result.preArtifactMismatches.length&&Object.values(result.exactMutableTestChecks).every(Boolean)?'PASS':'FAIL';
writeFileSync(e+'post-integrity.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
if(result.status!=='PASS')process.exitCode=1;
