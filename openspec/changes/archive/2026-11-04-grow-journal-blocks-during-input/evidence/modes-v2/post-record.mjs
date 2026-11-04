import {readFileSync,writeFileSync,copyFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const change='grow-journal-blocks-during-input',root='openspec/changes/'+change,e=root+'/evidence/modes-v2';
const read=p=>readFileSync(p,'utf8'),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
if(JSON.parse(read(e+'/post-review-integrity.json')).status!=='PASS')throw Error('Independent integrity check is not PASS');
for(const [src,dest]of [['docs/phase-control/CURRENT_PHASE.md','post-reviewed-control.md'],[root+'/tasks.md','post-reviewed-tasks.md'],[e+'/openspec-verify.md','post-reviewed-openspec-verify.md']])copyFileSync(src,e+'/'+dest);
writeFileSync(e+'/post-review.md',`# POST review — PASS

Fresh independent reviewer: /root/height_modes_post. Honest identity: GPT-6 (Codex, frontier model family; exact serving model ID unavailable). This context made no implementation, test, plan, control or prior-evidence edits. Writes are limited to its own review evidence under modes-v2.

The approved three-source delta implements the revised product decision. The presentation module separates durable auto/fixed preference and remembered height from derived line/preview/full geometry. Automatic reads as one measured line and edits at natural full height. Pointer resizing and arrow sizing select fixed; double-click and Enter/Space toggle without modifying height. Temporary disclosure is local to the mounted view, preserves preferred sizing, clears on true edit exit and mode/resize gestures, and keeps the editor DOM intact. Invalid content retains recovery rendering. Existing graph/session/editor code is preserved, so presentation controls add no graph authority or semantic writes. Version2 storage validates mode/UUID/finite bounded height, reads v1 only if v2 is absent, preserves legacy v1 for rollback, isolates graph keys and safely handles inaccessible/malformed data. Automatic natural geometry is not capped at6000px.

The stylesheet adds exactly three scoped fixed-stroke rules: centered24×3px #949e8e on the existing full-width underline, blue after the existing500ms hover and immediate focus/drag. The existing upper brush, square corners, baseline, guides and controls are retained. No extra icon, button or focus target is introduced. Static help identifies the current mode. I inspected automatic-edit, fixed-read and narrow-tall screenshots: full editing text fits, the fixed mark is subtle and centered, and tall content scrolls the main pane. Browser geometry and graph assertions complement the visual evidence.

The preserved legacy browser suite still has15cases and retains content/graph/caret/font/zoom/midpoint/hierarchy checks. Its few altered assertions directly express the approved auto/fixed and transient-disclosure semantics; clipping fixtures explicitly choose fixed height. Legacy BDD changes replace only the obsolete three-state cycle with two retained-height toggles. New browser regressions cover Enter/Shift+Enter/wrapping/rich paste/composition/deletion, focus/commit/read collapse, fixed input, exact restored heights, neutral-blue-neutral stroke, navigation/reload, temporary reveal, keyboard sizing, stable editor/caret and >6000px/narrow main-pane scrolling. Unit/property tests cover mode combinations, involution, scale/bounds and validated non-destructive preferences.

Independent integrity audit confirms all8502 preserved hashes, all30 revised PRE fingerprints and the frozen HEAD/BASE_COMMIT. Source scope is exactly presentation/view/style; main, rich editor, domain, worker, geometry and prior artifacts remain untouched. Actual revised phase:pre PASS predates production. Genuine RED evidence shows8unit/component failures and Enter remaining38px instead of >58px before implementation. A later blue-stroke specificity failure was repaired with a permanent regression, as documented. No seed/tolerance/baseline weakening was found. Required final evidence passes:13focused units; tagged4BDD scenarios/12steps with4unique new browser cases and all15legacy cases; legacy mode BDD;144files/631verify tests;21files/41parity tests;29ordinary/worker/layout browser regressions;37strict OpenSpec items; desktop build. Existing parity test-double/compatible:false provenance remains honest; this explicitly selected UI behavior is not represented as upstream UI execution.

Independent active strict validation and safe phase audit pass. My first integrity-script invocation falsely rejected the RED log because it assumed one space after Received; the unchanged log actually has three spaces. I preserved that initial script/result and corrected only whitespace parsing while additionally requiring Expected >58. The final audit passes; no product evidence or expected behavior was changed.

OpenSpec Verify implementation is PASS. Task1.4 and lifecycle completion are pending only this POST and actual phase:post; immutable reviewed tasks/control/Verify copies permit the implementer to record administrative completion after actual POST PASS. The live before/after metadata are byte-identical: same journal2026-10-14,6blocks,revision120 and canonical content hash. The recorded normal close/relaunch refresh made no user-text edits. No commit, sync, archive or next phase is authorized; schema-required archiveAllowed is technical eligibility only.

Findings: none. Run actual pnpm phase:post against this finalized report; a failure remains a hard stop.
`);
const pre=JSON.parse(read(e+'/pre-implementation-gate.json'));
const files=[...Object.keys(pre.reviewedArtifacts),root+'/.openspec.yaml',root+'/proposal.md',root+'/design.md',root+'/specs/editor-ui/spec.md',...['apps/web/src/basic-block-presentation.ts','apps/web/src/basic-block-view.tsx','apps/web/src/style.css','tests/unit/basic-block-presentation.test.ts','tests/unit/basic-block-view.test.tsx','tests/e2e/basic-journal-blocks.spec.ts','tests/e2e/journal-height-modes.spec.ts','tests/bdd/features/journal-height-modes.feature','tests/bdd/steps/journal-height-modes.steps.ts','tests/bdd/features/basic-journal-blocks.feature','tests/bdd/steps/basic-journal-blocks.steps.ts'],...['pre-implementation-gate.json','machine-pre.log','post-reviewed-control.md','post-reviewed-tasks.md','post-reviewed-openspec-verify.md','apply-before-post.json','tdd.md','red-unit.log','red-browser.log','red-browser-environment.log','red-stroke-hover.log','focused-unit.log','focused-bdd.log','legacy-mode-bdd.log','browser-automatic.log','browser-fixed.log','browser-disclosure.log','browser-legacy.log','verify.log','parity.log','regressions.log','openspec-all.log','build.log','typecheck.log','live-observation.md','live-before.json','live-after.json','post-safe-audit.log','post-strict.log','post-review-audit-initial.mjs','post-review-integrity-initial.json','post-review-audit.mjs','post-review-integrity.json','post-record.mjs','post-review.md'].map(p=>e+'/'+p),...readdirSync(e+'/browser').map(p=>e+'/browser/'+p)];
const reviewedArtifacts=Object.fromEntries([...new Set(files)].map(p=>[p,hash(p)]));
const verification=[
 ['pnpm test tests/unit/basic-block-presentation.test.ts tests/unit/basic-block-view.test.tsx','focused-unit.log','13 focused tests passed.'],
 ['pnpm test:bdd --tags @journal-height-modes','focused-bdd.log','4 scenarios/12 steps;4 unique new browser cases and15 preserved legacy cases; retries0.'],
 ["pnpm test:bdd --tags @basic-journal-blocks --name 'A chosen height'",'legacy-mode-bdd.log','Mode invariant BDD passed.'],
 ['pnpm verify','verify.log','144files/631tests and spec/boundary/typecheck/safe-gate checks pass.'],
 ['pnpm test:parity','parity.log','21files/41tests; provenance unchanged.'],
 ['pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/day-page-layout.spec.ts tests/e2e/browser-worker.spec.ts --retries=0','regressions.log','29 unchanged-editor/worker/layout browser regressions pass.'],
 ['pnpm exec openspec validate --all --strict','openspec-all.log','37items pass.'],
 ['pnpm build:desktop','build.log','Desktop build passes.'],
 ['pnpm check:phase-gate','post-safe-audit.log','Independent safe machine audit passes.'],
 ['pnpm exec openspec validate grow-journal-blocks-during-input --strict','post-strict.log','Independent active strict validation passes.'],
 ['node '+e+'/post-review-audit.mjs','post-review-integrity.json','8502 preserved files,30 PRE fingerprints,frozenHEAD,approved source scope,required evidence and live metadata pass.']
].map(([command,file,notes])=>({command,status:'PASS',evidence:e+'/'+file,notes}));
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)',implementationModel:pre.implementationModel,testFixModel:pre.testFixModel,changeName:change,phase:'07',reviewSession:'/root/height_modes_post '+new Date().toISOString(),preconditions:[
 'Distinct fresh read-only reviewer with honest inherited model family; writes only own review evidence.',
 'Revised modes-v2 PRE and actual phase:pre pass; frozen baseline and approved source/test scope remain intact.',
 'All8502 preserved hashes and all30 PRE fingerprints match; exact three-source implementation reviewed.',
 'Required final evidence, OpenSpec implementation verification and independent safe machine audit pass.',
 'Task1.4 is administrative pending final POST and actual phase:post; no commit/archive/sync/next phase authorized.'
],reviewedArtifacts,verification,openSpecVerify:'PASS',machineGate:'PASS',machineGateMeaning:'Independent safe audit passed; actual machine POST follows finalized evidence.',parity:'PASS',parityMeaning:'Pinned semantic corpus unchanged and passing; test-double/compatible:false provenance preserved; selected UI mechanics are explicit product behavior.',findings:[],postconditions:[
 'Automatic read-one-line/edit-full, fixed drag height, retained-height mode toggles and central fixed stroke match authorized concept.',
 'Graph worker authority, canonical content/identity, ordinary/event editors and prior phase dependencies remain preserved.',
 'Required regression/property/BDD/browser/full verification/parity/strict/build and independent scope/integrity checks pass.',
 'Reviewed administrative snapshots allow task1.4 completion after actual machine POST PASS only.',
 'No archive,sync,commit or next phase authorized.'
],archiveAllowed:true,archiveAuthorization:false,nextPhaseAllowed:false,notes:'archiveAllowed records schema-required technical eligibility only; operator scope and CURRENT_PHASE prohibit archive.'};
writeFileSync(e+'/post-implementation-gate.json',JSON.stringify(report,null,2)+'\n');console.log('POST PASS recorded with '+Object.keys(reviewedArtifacts).length+' fingerprints.');
