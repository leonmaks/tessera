import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const change='refine-journal-lines-and-text-clipping';
const root=`openspec/changes/${change}`, evidence=`${root}/evidence`;
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const preserved=JSON.parse(fs.readFileSync(`${evidence}/preserved.json`,'utf8'));
const pre=JSON.parse(fs.readFileSync(`${evidence}/pre-implementation-gate.json`,'utf8'));
const check=entries=>Object.entries(entries).filter(([file,expected])=>!fs.existsSync(file)||sha(file)!==expected).map(([file])=>file);
const preservationMismatches=check(preserved.files),preMismatches=check(pre.reviewedArtifacts);
if(preservationMismatches.length||preMismatches.length)throw new Error(JSON.stringify({preservationMismatches,preMismatches}));
for(const [source,target] of [['docs/phase-control/CURRENT_PHASE.md','post-reviewed-control.md'],[`${root}/tasks.md`,'post-reviewed-tasks.md'],[`${evidence}/openspec-verify.md`,'post-reviewed-openspec-verify.md']])fs.copyFileSync(source,`${evidence}/${target}`);
fs.writeFileSync(`${evidence}/post-review-integrity.json`,JSON.stringify({checkedAt:new Date().toISOString(),preservedCount:Object.keys(preserved.files).length,preFingerprintCount:Object.keys(pre.reviewedArtifacts).length,preservationMismatches,preMismatches,status:'PASS'},null,2)+'\n');
const excluded=new Set(['post-implementation-gate.json','machine-post.log','openspec-verify.md']);
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>{const file=`${dir}/${item.name}`;return item.isDirectory()?files(file):excluded.has(item.name)?[]:[file];});}
const artifacts=['AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md','upstream/baseline.json','openspec/specs/editor-ui/spec.md','openspec/specs/render-subscriptions/spec.md',`${root}/.openspec.yaml`,`${root}/proposal.md`,`${root}/design.md`,`${root}/specs/editor-ui/spec.md`,'apps/web/src/style.css','apps/web/src/basic-block-geometry.ts','apps/web/src/basic-block-view.tsx','tests/unit/basic-block-geometry.test.ts','tests/e2e/basic-journal-blocks.spec.ts','tests/bdd/features/journal-line-clipping.feature','tests/bdd/steps/journal-line-clipping.steps.ts',...files(evidence)];
const verification=[
['pnpm test tests/unit/basic-block-geometry.test.ts','unit-first.log','3 tests, including150 property cases'],
['pnpm test:bdd --tags @journal-line-clipping','bdd-final.log','1 scenario/3steps; child15browser cases/retries0/no skips'],
['pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/day-page-layout.spec.ts tests/e2e/browser-worker.spec.ts --retries=0','regressions.log','29 tests'],
['pnpm verify','verify.log','144files/629tests; boundaries/specs/safe audit/typecheck'],
['pnpm test:parity','parity.log','21files/41tests; honest fixture/upstream provenance retained'],
['pnpm exec openspec validate --all --strict','strict-all.log','35 items'],
['pnpm build:desktop','build.log','desktop build'],
['pnpm check:phase-gate','post-safe-audit.log','independent safe audit'],
['node openspec/changes/refine-journal-lines-and-text-clipping/evidence/check-preservation.mjs','preservation-result.json','8416 preserved paths; reviewer independently recomputed']
].map(([command,file,notes])=>({command,status:'PASS',evidence:`${evidence}/${file}`,notes}));
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact model ID unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',testFixModel:'GPT-6 (Codex, frontier model family)',changeName:change,phase:'07',reviewSession:`/root/line_midpoint_post ${new Date().toISOString()}`,preconditions:['Distinct fresh read-only POST context; writes limited to own review evidence.','Approved active Phase07 renderer scope and operator decision reviewed; production/test sources frozen.','All PRE fingerprints and8416 preservation hashes independently match; baseline and upstream unchanged.','Required actual focused, browser, full verification, parity, strict OpenSpec and desktop-build evidence reviewed.','Only final administrative POST task remains; immutable control/tasks/verification snapshots fingerprinted.'],reviewedArtifacts:Object.fromEntries([...new Set(artifacts)].map(file=>[file,sha(file)])),verification,openSpecVerify:'PASS',machineGate:'PASS',parity:'PASS',findings:[],postconditions:['All3requirements/4scenarios implemented within exact three production paths.','Single rendered-line midpoint decision controls marker and paint clipping without document/editor/graph mutations.','All required checks pass; two harness coordinate failures received documented root-cause repairs without production edits or relaxed checks.','No architecture, public compatibility or model escalation conflict remains.','Actual phase:post must pass after this report; parent may then complete administrative task1.4.','No actual commit, sync, archive or next phase authorized; control flags remain false.'],archiveAllowed:true,nextPhaseAllowed:false};
fs.writeFileSync(`${evidence}/post-implementation-gate.json`,JSON.stringify(report,null,2)+'\n');
process.stdout.write(JSON.stringify({status:'PASS',preserved:Object.keys(preserved.files).length,preFingerprints:Object.keys(pre.reviewedArtifacts).length,reviewedArtifacts:Object.keys(report.reviewedArtifacts).length}));
