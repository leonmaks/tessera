import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const e='openspec/changes/add-keyboard-shortcuts-dialog/evidence';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const git=args=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8'});
const inherited=read(`${e}/inherited-readonly-manifest.json`),overlay=read(`${e}/overlay-manifest.json`),freeze=read(`${e}/source-freeze.json`);
const prior=read('openspec/changes/preserve-rich-article-paste/evidence/post-implementation-gate.json');
const pre=read(`${e}/pre-implementation-gate.json`),errors=[];
const verify=(map,label)=>{for(const[p,h]of Object.entries(map))if(sha(p)!==h)errors.push(`${label}: ${p}`);};
verify(inherited,'Inherited drift');verify(freeze,'Source freeze drift');verify(pre.reviewedArtifacts,'PRE drift');
for(const[p,s]of Object.entries(overlay.snapshots))if(sha(s.snapshot)!==s.sha256)errors.push(`Overlay drift: ${p}`);
for(const[p,h]of Object.entries(prior.reviewedArtifacts)){
 const actual=['apps/web/src/main.tsx','apps/web/src/style.css'].includes(p)?overlay.snapshots[p].snapshot:p;
 if(sha(actual)!==h)errors.push(`Prior POST drift: ${p}`);
}
const changed=[...new Set([git(['diff','--name-only','-z',overlay.gitBase,'HEAD']),git(['diff','--name-only','-z']),git(['diff','--cached','--name-only','-z']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(s=>s.split('\0').filter(Boolean)))];
const unexpected=changed.filter(p=>!p.startsWith('openspec/changes/add-keyboard-shortcuts-dialog/')&&p!=='docs/phase-control/CURRENT_PHASE.md'&&!(p in freeze)&&!(p in inherited));
errors.push(...unexpected.map(p=>`Unexpected path: ${p}`));
if(git(['rev-parse','HEAD']).trim()!==overlay.gitBase)errors.push('Base commit moved');
const checks={status:errors.length?'FAIL':'PASS',reviewSession:'/root/shortcuts_post',reviewedAt:new Date().toISOString(),inheritedReadonlyCount:Object.keys(inherited).length,sourceFrozenCount:Object.keys(freeze).length,preArtifacts:Object.keys(pre.reviewedArtifacts).length,priorPostArtifacts:Object.keys(prior.reviewedArtifacts).length,baseCommit:overlay.gitBase,unexpected,errors};
writeFileSync(`${e}/post-review-integrity.json`,JSON.stringify(checks,null,2)+'\n');
console.log(JSON.stringify(checks,null,2));
if(errors.length)process.exitCode=1;
