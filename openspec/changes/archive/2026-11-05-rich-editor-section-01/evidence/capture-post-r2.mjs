import {readFileSync,writeFileSync,copyFileSync,mkdirSync,existsSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const root='openspec/changes/rich-editor-section-01',e=`${root}/evidence`,hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const prior=JSON.parse(readFileSync(`${e}/acceptance-before-post.json`,'utf8'));
const checks=[['pnpm verify','verify-post-repair.log',/Test Files\s+183 passed[\s\S]*Tests\s+752 passed/,{files:183,tests:752}],['pnpm test:bdd --tags @rich-editor-section-01','bdd-post-repair.log',/56 scenarios \(56 passed\)[\s\S]*353 steps \(353 passed\)/,{scenarios:56,steps:353}],['pnpm test:e2e section + article regression corpus','web-post-repair.log',/46 passed/,{tests:46}],['pnpm test:desktop isolated built restart/menu/caret','desktop-post-repair.log',/1 passed/,{tests:1}]];
checks.push(['pnpm test:parity','parity-post-repair.log',/Test Files\s+23 passed[\s\S]*Tests\s+43 passed/,{files:23,tests:43}]);
checks.push(['pnpm check:phase-gate','audit-post-repair.log',/GATE_STATUS: PASS/,{}],['pnpm exec openspec validate rich-editor-section-01 --strict','strict-post-repair.log',/is valid/,{}]);
const verification=checks.map(([command,file,pattern,counts])=>{const evidence=`${e}/${file}`;if(!pattern.test(readFileSync(evidence,'utf8')))throw Error(`Missing PASS: ${file}`);return{command,status:'PASS',exitCode:0,evidence,...counts};});
const ledger={...prior,recordedAt:new Date().toISOString(),qualification:'Post-R1 regression-first unwrap repair. Actual successful tool exits; full suites rerun on final sources. Prior unchanged-menu, explicit parity and RED evidence remains historical and is not summed.',verification:[...verification,...prior.verification.filter(v=>v.command.includes('parity')||v.command.includes('unchanged editor-menu'))],sourceFingerprints:Object.fromEntries(Object.keys(prior.sourceFingerprints).map(p=>[p,hash(p)])),priorFailedReview:`${e}/post-implementation-gate-r1.json`,repair:`${e}/post-repair.md`};
writeFileSync(`${e}/acceptance-post-repair.json`,JSON.stringify(ledger,null,2)+'\n');
const original=JSON.parse(readFileSync(`${e}/post-review-manifest.json`,'utf8'));
for(const[p,item]of Object.entries(original))if(hash(p)!==item.sha256)throw Error(`Original snapshot changed ${p}`);
const extras=['acceptance-post-repair.json','post-review-manifest.json','post-implementation-gate-r1.json','post-review-r1.md','post-repair.md','unwrap-caret-red.log','unwrap-caret-bdd-red.log','unwrap-caret-green.log','verify-post-repair.log','bdd-post-repair.log','web-post-repair.log','desktop-build-post-repair.log','desktop-post-repair.log','sync-editor-spec.mjs','sync-specs-instructions.json'];
extras.push('parity-post-repair.log','audit-post-repair.log','strict-post-repair.log');
const files=new Set([...Object.values(original).map(v=>v.source),...extras.map(p=>`${e}/${p}`)]),manifest={};
for(const source of files){const short=source.startsWith(root+'/')?'change/'+source.slice(root.length+1):source;const path=`${e}/post-r2-snapshots/${short}${source.endsWith('.log')?'.txt':''}`;if(existsSync(path))throw Error(`Refuse overwrite ${path}`);mkdirSync(dirname(path),{recursive:true});copyFileSync(source,path);manifest[path]={source,sha256:hash(path)};}
writeFileSync(`${e}/post-r2-manifest.json`,JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({status:'CAPTURED',sources:Object.keys(ledger.sourceFingerprints).length,snapshots:Object.keys(manifest).length}));
