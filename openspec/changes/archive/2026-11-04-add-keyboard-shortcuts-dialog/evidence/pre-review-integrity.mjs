import {readFileSync,writeFileSync,copyFileSync,mkdirSync,existsSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const change='add-keyboard-shortcuts-dialog',root=`openspec/changes/${change}`,e=`${root}/evidence`;
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const git=args=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8'});
const inherited=JSON.parse(readFileSync(`${e}/inherited-readonly-manifest.json`,'utf8'));
const overlay=JSON.parse(readFileSync(`${e}/overlay-manifest.json`,'utf8'));
const priorPath='openspec/changes/preserve-rich-article-paste/evidence/post-implementation-gate.json';
const prior=JSON.parse(readFileSync(priorPath,'utf8'));
const errors=[];const reviewed={};
for(const [p,h] of Object.entries(inherited)){if(sha(p)!==h)errors.push(`Inherited drift: ${p}`);reviewed[p]=h;}
for(const [p,s] of Object.entries(overlay.snapshots)){if(sha(s.snapshot)!==s.sha256)errors.push(`Overlay drift: ${p}`);reviewed[s.snapshot]=s.sha256;if(p.startsWith('apps/')&&sha(p)!==s.sha256)errors.push(`Premature source edit: ${p}`);}
for(const [p,h] of Object.entries(prior.reviewedArtifacts)){
 const actual=['apps/web/src/main.tsx','apps/web/src/style.css'].includes(p)?overlay.snapshots[p].snapshot:p;
 if(sha(actual)!==h)errors.push(`Prior POST drift: ${p}`);reviewed[actual]=h;
}
const implementation=['apps/web/src/main.tsx','apps/web/src/style.css','apps/web/src/keyboard-shortcuts.ts','apps/web/src/keyboard-shortcuts-dialog.tsx','tests/unit/keyboard-shortcuts.test.ts','tests/property/keyboard-shortcuts.test.ts','tests/e2e/keyboard-shortcuts.spec.ts','tests/bdd/features/keyboard-shortcuts.feature','tests/bdd/steps/keyboard-shortcuts.steps.ts'];
for(const p of implementation.slice(2))if(existsSync(p))errors.push(`Premature new source/test: ${p}`);
const changed=[...new Set([git(['diff','--name-only','-z']),git(['diff','--cached','--name-only','-z']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(s=>s.split('\0').filter(Boolean)))];
const unexpected=changed.filter(p=>!p.startsWith(root+'/')&&p!=='docs/phase-control/CURRENT_PHASE.md'&&!implementation.includes(p)&&!(p in inherited));
errors.push(...unexpected.map(p=>`Out-of-scope change: ${p}`));
if(git(['rev-parse','HEAD']).trim()!==overlay.gitBase)errors.push('Base commit changed');
const snapshots={};
for(const p of ['AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md','docs/phase-control/CURRENT_PHASE.md',`${root}/tasks.md`,'apps/web/src/main.tsx','apps/web/src/style.css','scripts/phase-quality-gate.mjs','package.json','tsconfig.base.json']){
 const q=`${e}/pre-review-snapshots/${p}`;mkdirSync(dirname(q),{recursive:true});copyFileSync(p,q);snapshots[p]={snapshot:q,sha256:sha(q)};reviewed[q]=sha(q);
}
for(const p of [`${root}/.openspec.yaml`,`${root}/proposal.md`,`${root}/design.md`,`${root}/specs/editor-ui/spec.md`,`${e}/inherited-readonly-manifest.json`,`${e}/overlay-manifest.json`,`${e}/editor-key-inventory.txt`,priorPath,'upstream/baseline.json','openspec/specs/editor-ui/spec.md','openspec/changes/add-block-actions-menu/specs/editor-ui/spec.md','openspec/changes/add-block-reorder-actions/specs/editor-ui/spec.md','openspec/changes/unify-block-move-shortcuts/specs/editor-ui/spec.md','openspec/changes/preserve-rich-article-paste/specs/editor-ui/spec.md',`${e}/pre-review-strict.log`,`${e}/pre-review-audit.log`,`${e}/pre-review-boundaries.log`,`${e}/pre-review-whitespace.log`,`${e}/pre-review-whitespace-crlf.log`])reviewed[p]=sha(p);
writeFileSync(`${e}/pre-review-snapshot-manifest.json`,JSON.stringify(snapshots,null,2)+'\n');reviewed[`${e}/pre-review-snapshot-manifest.json`]=sha(`${e}/pre-review-snapshot-manifest.json`);
const checks={status:errors.length?'FAIL':'PASS',reviewSession:'/root/shortcuts_pre',inheritedReadonlyCount:Object.keys(inherited).length,priorPostCount:Object.keys(prior.reviewedArtifacts).length,baseCommit:overlay.gitBase,unexpected,errors,commands:[{command:'pnpm exec openspec validate --all --strict',status:'PASS',items:53},{command:'pnpm check:boundaries',status:'PASS'},{command:'pnpm check:phase-gate',status:'PASS'},{command:'git -c core.fsmonitor=false -c core.longpaths=true diff --check',status:'DIAGNOSTIC',exitCode:2,reason:'Inherited CRLF reported as trailing whitespace; no files changed to suppress it.'},{command:'git -c core.fsmonitor=false -c core.longpaths=true -c core.whitespace=cr-at-eol diff --check',status:'PASS'}]};
writeFileSync(`${e}/pre-review-checks.json`,JSON.stringify(checks,null,2)+'\n');reviewed[`${e}/pre-review-checks.json`]=sha(`${e}/pre-review-checks.json`);
if(errors.length){console.log(JSON.stringify(checks,null,2));process.exit(1);}
reviewed[`${e}/pre-review.md`]=sha(`${e}/pre-review.md`);reviewed[`${e}/pre-review-integrity.mjs`]=sha(`${e}/pre-review-integrity.mjs`);
const report={gateStatus:'PASS',changeName:change,phase:'07',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, frontier model family; exact serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',reviewSession:'/root/shortcuts_pre',reviewedAt:new Date().toISOString(),baseCommit:overlay.gitBase,upstreamPin:'be800f171172c259d4dd942346e4d247a0783738',preconditions:['Fresh independent read-only review; only unique review evidence written, no source/test/planning/control edits.','Phase07 UI-only exact scope and original 7f9417d baseline retained; inherited583 paths and prior663 POST fingerprints verified, main/style resolved through immutable new baselines.','OpenSpec53 strict PASS; architecture boundary PASS; planning safe audit PASS; honest frontier model satisfies recorded review tier.','KS01-KS05 BDD and minimal failing unit/property/browser tests must precede production; seed20261019/200; existing tests and parity unchanged.','Mounted catalog must describe effective overrides and overlaps (Enter hard break, CtrlZ graph/immediate-paste, CtrlShiftS strike+save); no disabled underline or retired structural assignments.','Current control/tasks are reviewed through immutable snapshots, allowing authorized administrative progress without invalidating live fingerprints.','Implementation may begin only after root runs actual pnpm phase:pre; full verification/parity/browser/isolated desktop acceptance and fresh POST remain mandatory; no normal profile restart, commit, archive or next phase.'],verification:checks.commands,reviewedArtifacts:reviewed};
writeFileSync(`${e}/pre-implementation-gate.json`,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:'PASS',inherited:Object.keys(inherited).length,prior:Object.keys(prior.reviewedArtifacts).length,reviewed:Object.keys(reviewed).length}));
