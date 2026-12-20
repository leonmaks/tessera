import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const active='openspec/changes/align-rich-section-disclosure';
const archived='openspec/changes/archive/2026-11-07-align-rich-section-disclosure';
const close=process.argv.includes('--archived'), root=close?archived:active, e=root+'/evidence';
const hash=p=>existsSync(p)?createHash('sha256').update(readFileSync(p)).digest('hex'):null;
const read=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const json=p=>JSON.parse(read(p));
const check=(p,h)=>{if(hash(p)!==h)throw Error('Drift: '+p);};
const base=json(e+'/baseline.json'), sync=json(e+'/sync-preview.json');
const relocate=p=>close&&p.startsWith(active+'/')?archived+p.slice(active.length):p;
for(const [p,h] of Object.entries(base.inherited))check(p,h);
const git=(args,cwd=process.cwd())=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{cwd,encoding:'utf8',maxBuffer:16*1024*1024}).trim();
const head=git(['rev-parse','HEAD']), upstream=git(['rev-parse','HEAD'],'.reference/logseq');
if(head!==base.base||upstream!==json('upstream/baseline.json').commit||git(['diff','--name-only','HEAD','--'],'.reference/logseq'))throw Error('Baseline drift');
const control='docs/phase-control/CURRENT_PHASE.md', main='openspec/specs/editor-ui/spec.md';
const files=new Set([...git(['diff','--name-only','-z','HEAD','--']).split('\0'),...git(['ls-files','--others','--exclude-standard','-z']).split('\0')].filter(Boolean));
for(const p of files)if(!(p in base.inherited)&&!(p in base.owned)&&![control,main].includes(p)&&!p.startsWith(root+'/'))throw Error('Outside scope: '+p);
check(main,close?sync.afterSha256:sync.beforeSha256);
const reviews=[['pre','pre-review-r1.json','FAIL'],['pre-r2','pre-implementation-gate-r2.json','PASS'],['pre-r3','pre-implementation-gate.json','PASS'],...(close?[['post','post-implementation-gate.json','PASS']]:[])];
let snapshots=0;
for(const [stage,reportName,status] of reviews){
 const manifest=e+'/'+stage+'-manifest.json', report=json(e+'/'+reportName);
 const m=json(manifest);
 if(report.gateStatus!==status||report.manifestSha256!==hash(manifest)||
    JSON.stringify(report.reviewedArtifacts)!==JSON.stringify(Object.fromEntries(Object.entries(m).map(([p,v])=>[p,v.sha256]))))throw Error('Review provenance: '+stage);
 for(const [p,v] of Object.entries(m)){check(relocate(p),v.sha256);snapshots++;}
}
const tasks=read(root+'/tasks.md'), done=[...tasks.matchAll(/^- \[x\]/gm)].length, pending=[...tasks.matchAll(/^- \[ \]/gm)].length;
if(done!==(close?5:4)||done+pending!==5)throw Error('Task checkpoint incorrect');
if(existsSync(close?active:archived))throw Error('Unexpected other change directory');
const sourceFingerprints=Object.fromEntries(Object.keys(base.owned).map(p=>[p,hash(p)]));
if(Object.values(sourceFingerprints).includes(null))throw Error('Source missing');
const evidence=[
 ['Focused Chromium disclosure/formatting','green.txt',/3 passed/],
 ['Executable BDD','bdd.txt',/3 scenarios \(3 passed\)[\s\S]*14 steps \(14 passed\)/],
 ['Existing Chromium section, caret and typography regression','regression.txt',/\d+ passed/],
 ['Desktop build','desktop-build.txt',/built in/],
 ['Isolated Electron visual acceptance','desktop-check.txt',/desktop disclosure and read-to-edit formatting PASS/],
 ['pnpm test:parity --maxWorkers=1','parity.txt',/Tests\s+\d+ passed/],
 ['pnpm verify','verify-final.log',/Tests\s+\d+ passed/],
 ['Strict OpenSpec','strict-post.txt',/0 failed/],
 ['Scope and model audit','audit-post.txt',/GATE_STATUS: PASS/],
];
const verification=evidence.map(([command,file,re])=>{
 const p=e+'/'+file,text=read(p);
 if(!re.test(text)||/\[ELIFECYCLE\]|GATE_STATUS: FAIL|\b[1-9]\d* failed\s*\(/.test(text))throw Error('Missing successful test: '+file);
 return {command,status:'PASS',evidence:p,sha256:hash(p)};
});
const record={status:'PASS',head,upstream,snapshots,done,pending,inherited:Object.keys(base.inherited).length,sourceFingerprints,verification};
if(close){
 const accepted=json(e+'/acceptance.json');
 for(const [p,h] of Object.entries(accepted.sourceFingerprints))check(p,h);
 for(const v of accepted.verification)check(relocate(v.evidence),v.sha256);
 const relocation=json(e+'/archive-relocation.json');
 for(const [p,h] of Object.entries(relocation.originalReportAndManifestBytes))check(relocate(p),h);
 for(const line of ['ACTIVE_CHANGE: archive/2026-11-07-align-rich-section-disclosure','PHASE_STATUS: HANDOFF_REQUIRED','NEXT_PHASE_ALLOWED: false','ARCHIVE_ALLOWED: false','PRE_IMPLEMENTATION_GATE: '+e+'/pre-implementation-gate.json','POST_IMPLEMENTATION_GATE: '+e+'/post-implementation-gate.json']){
   if(!read(control).split(/\r?\n/).includes(line))throw Error('Final control: '+line);
 }
 for(const f of ['phase-post.txt','phase-post-after-sync.txt','audit-final.txt'])if(!read(e+'/'+f).includes('GATE_STATUS: PASS'))throw Error('Gate missing: '+f);
 if(!read(e+'/audit-final.txt').includes('IMPLEMENTATION_LOCKED: true')||!read(e+'/strict-final.txt').includes('0 failed'))throw Error('Final audit or strict missing');
}
const result=e+(close?'/archive-integrity.json':'/acceptance.json');
writeFileSync(result,JSON.stringify(record,null,2)+'\n',{flag:'wx'});
if(close){
 const p=e+'/closure-manifest.json';
 const names=[control,main,'upstream/baseline.json',...Object.keys(sourceFingerprints),root+'/tasks.md',
   ...readdirSync(e,{withFileTypes:true}).filter(f=>f.isFile()).map(f=>e+'/'+f.name)];
 writeFileSync(p,JSON.stringify(Object.fromEntries([...new Set(names)].map(f=>[f,hash(f)])),null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({snapshots,closureFiles:new Set(names).size,sha256:hash(p)}));
}else console.log(JSON.stringify({snapshots,done,checks:verification.length}));
