import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const change='openspec/changes/apply-upper-brush-block-hover',e=change+'/evidence';
const read=p=>readFileSync(p,'utf8'),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const requireMatch=(file,pattern)=>{if(!pattern.test(read(e+'/'+file)))throw new Error('Missing complete PASS evidence: '+file);};
requireMatch('verify.log',/629 passed/);
requireMatch('parity.log',/41 passed/);
requireMatch('regressions.log',/29 passed/);
requireMatch('bdd-final.log',/1 scenario \(1 passed\)/);
requireMatch('strict-all.log',/36 passed, 0 failed/);
requireMatch('post-safe-audit.log',/GATE_STATUS: PASS/);
requireMatch('post-strict.log',/is valid/);
const integrity=JSON.parse(read(e+'/post-review-integrity.json'));
if(integrity.status!=='PASS')throw new Error('Independent integrity audit failed');
for(const [source,target]of [['docs/phase-control/CURRENT_PHASE.md','post-reviewed-control.md'],[change+'/tasks.md','post-reviewed-tasks.md'],[e+'/openspec-verify.md','post-reviewed-openspec-verify.md']])copyFileSync(source,e+'/'+target);
const review=`# POST review — PASS\n\nFresh reviewer: /root/brush_post. Honest identity: GPT-6 (Codex, frontier model family; exact serving model ID unavailable). This context made no production, test, planning, control or previous-evidence edits; writes are limited to its own active-change review evidence.\n\nThe source delta is exactly four approved stylesheet line replacements relative to the frozen entry stylesheet. It changes basic journal frame/content corners to zero, replaces flat hover with the selected upper-right radial gradient (110% by210px,10% peak,4.8% intermediate at42%,transparent90%), and makes the lower rule span the full width with square ends. Transparent border, dimensions, sizing hit zone,500ms delay,160ms transitions, controls, event handlers, tree/graph semantics, saved heights and ordinary-page selectors are retained. Existing test changes replace only superseded visual expectations and the matching descriptive title. No assertions for unchanged behavior were removed.\n\nIndependent reconstruction and preservation audit confirms exact production scope,8,459 untouched frozen paths and all PRE fingerprints intact. The existing tagged BDD scenario runs and requires all15 Playwright behavior cases with retries0/no skips. Expected RED captured two visual mismatches before the CSS edit, while the existing chosen-height triangle case passed. Current BDD and29 ordinary content/worker/layout regressions pass. Full verify144files/629tests, parity21files/41tests, strict all36items and desktop build pass. Existing parity test-double/compatible:false provenance is preserved; user-selected styling is not represented as upstream execution.\n\nI inspected all three after screenshots and computed before/after evidence for1/5/30lines:732px width and39/151/851px heights stay identical, idle has no gradient, hover uses the selected brush, corners/rule ends are square and the lower rule spans full width. The separately recorded live user-journal observation reports normal semantic close/start, refreshed appearance, retained tree/height and no user-content edits. The synthetic CSS inspection is only presentation evidence, complemented by real editor tests and that live observation.\n\nIndependent active strict validation and safe machine audit pass. OpenSpec Verify records no unresolved implementation issue. Task1.4 remains administrative until this POST and actual pnpm phase:post pass; reviewed task/control/Verify snapshots are frozen to preserve the review while that authorized completion is recorded. No commit, sync, archive or next phase is authorized. archiveAllowed in JSON denotes schema-required eligibility only.\n\nFindings: none.\n`;
writeFileSync(e+'/post-review.md',review);
const pre=JSON.parse(read(e+'/pre-implementation-gate.json'));
const reviewedArtifacts={...pre.reviewedArtifacts};
const paths=['apps/web/src/style.css','tests/e2e/basic-journal-blocks.spec.ts','tests/parity/editor-ui.test.ts',change+'/.openspec.yaml',change+'/proposal.md',change+'/design.md',change+'/specs/editor-ui/spec.md',...['pre-implementation-gate.json','machine-pre.log','post-reviewed-control.md','post-reviewed-tasks.md','post-reviewed-openspec-verify.md','apply-before-post.json','tdd.md','browser-red.log','inspect-brush.mjs','brush-before.json','brush-after.json','brush-after-0.png','brush-after-1.png','brush-after-2.png','live-observation.md','check-preservation.mjs','preservation-result.json','verify.log','parity.log','bdd-final.log','regressions.log','strict-all.log','build.log','post-safe-audit.log','post-strict.log','post-review-audit.mjs','post-review-integrity.json','post-record.mjs','post-review.md'].map(f=>e+'/'+f)];
for(const path of paths)reviewedArtifacts[path]=hash(path);
const verification=[
 ['pnpm test:bdd --tags @journal-line-clipping','bdd-final.log','One tagged scenario requires all15 real editor browser cases, no skips/retries.'],
 ['pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/day-page-layout.spec.ts tests/e2e/browser-worker.spec.ts --retries=0','regressions.log','29 real browser regressions passed.'],
 ['pnpm verify','verify.log','144 files /629 tests; specs, boundaries, typecheck and safe phase audit pass.'],
 ['pnpm test:parity','parity.log','21 files /41 tests; existing provenance unchanged.'],
 ['pnpm exec openspec validate --all --strict','strict-all.log','36 items passed.'],
 ['pnpm build:desktop','build.log','Desktop build passed; existing bundler advisories only.'],
 ['pnpm check:phase-gate','post-safe-audit.log','Independent fresh read-only safe machine audit passed.'],
 ['pnpm exec openspec validate apply-upper-brush-block-hover --strict','post-strict.log','Independent active strict validation passed.'],
 ['node '+e+'/post-review-audit.mjs','post-review-integrity.json','Independent exact four-CSS-substitution,8,459 frozen paths,PRE fingerprints and before/after presentation audit passed.']
].map(([command,file,notes])=>({command,status:'PASS',evidence:e+'/'+file,notes}));
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)',implementationModel:pre.implementationModel,testFixModel:pre.testFixModel,changeName:'apply-upper-brush-block-hover',phase:'07',reviewSession:'/root/brush_post '+new Date().toISOString(),preconditions:[
 'Distinct fresh read-only reviewer; writes only own active-change review evidence; honest frontier-family identity.',
 'Active VERIFICATION change, fixed baseline and prior actual machine PRE PASS.',
 'Approved planning and all PRE fingerprints intact; exactly four approved CSS line changes and only superseded visual expectations changed.',
 '8,459 frozen paths untouched; all required verification logs,OpenSpec Verify and independent safe machine audit pass.',
 'Tasks1.1–1.3 complete; task1.4 awaits final POST and actual machine POST. Operator forbids commit/sync/archive/next phase.'
],reviewedArtifacts,verification,openSpecVerify:'PASS',machineGate:'PASS',machineGateMeaning:'Independent safe audit passed; actual machine POST must follow this finalized evidence.',parity:'PASS',parityMeaning:'Existing pinned corpus passes unchanged; test-double/compatible:false cases remain honest and user-defined CSS is not claimed as executable upstream parity.',findings:[],postconditions:[
 'Requested upper brush,square corners and full-width straight lower rule are the sole product behavior delta.',
 'Real editor mechanics,geometry,graph identity/content and prior phase dependencies remain covered and unchanged.',
 'Required tests,typecheck,boundaries,spec validation,parity,build,independent preservation and safe audit pass.',
 'Frozen reviewed administrative snapshots allow task1.4 completion only after actual machine POST PASS.',
 'No commit,sync,archive or next phase authorized.'
],archiveAllowed:true,archiveAuthorization:false,nextPhaseAllowed:false,notes:'archiveAllowed denotes schema-required technical eligibility; current control and explicit operator scope forbid archive.'};
writeFileSync(e+'/post-implementation-gate.json',JSON.stringify(report,null,2)+'\n');
console.log('POST PASS recorded with '+Object.keys(reviewedArtifacts).length+' fingerprints.');
