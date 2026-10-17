import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
const active='openspec/changes/refine-basic-editing-blocks', evidence=`${active}/evidence`;
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const read=path=>readFileSync(path,'utf8');
if(existsSync(`${evidence}/post-implementation-gate.json`))throw new Error('Refusing to replace a POST report');
if(JSON.parse(read(`${evidence}/post-review-preservation-final.json`)).status!=='PASS')throw new Error('Final independent audit must PASS');
const reviewedArtifacts={};
const frozen=['docs/phase-control/CURRENT_PHASE.md',`${active}/proposal.md`,`${active}/design.md`,`${active}/tasks.md`,`${active}/specs/editor-ui/spec.md`,`${evidence}/pre-post-apply.json`,'openspec/specs/editor-ui/spec.md'];
for(const path of frozen){const target=`${evidence}/post-review-final-snapshots/${path}`;if(existsSync(target))throw new Error(`Refusing to replace ${target}`);mkdirSync(dirname(target),{recursive:true});copyFileSync(path,target);reviewedArtifacts[target]=hash(target);}
const direct=[
  'AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md','openspec/config.yaml','upstream/baseline.json','scripts/phase-quality-gate.mjs',
  'openspec/specs/render-subscriptions/spec.md','openspec/specs/outliner/spec.md','openspec/specs/tasks-journals/spec.md','openspec/specs/project-journals/spec.md','openspec/specs/project-journal-runtime/spec.md','openspec/specs/phase-quality-gates/spec.md','openspec/specs/compatibility-oracle/spec.md',
  'apps/web/src/main.tsx','apps/web/src/style.css','apps/web/src/basic-block-presentation.ts','apps/web/src/basic-block-view.tsx','apps/web/src/block-content-view.tsx','apps/web/src/block-content-folding.ts','apps/web/src/rich-readonly-view.tsx','apps/web/src/icons.tsx',
  'tests/unit/basic-block-presentation.test.ts','tests/unit/basic-block-view.test.tsx','tests/e2e/basic-journal-blocks.spec.ts','tests/e2e/day-page-layout.spec.ts','tests/bdd/features/basic-journal-blocks.feature','tests/bdd/steps/basic-journal-blocks.steps.ts',
  'tests/unit/block-content-view.test.tsx','tests/unit/block-content-folding.test.ts','tests/property/block-content-folding-invariants.test.ts','tests/e2e/block-content-folding.spec.ts','tests/e2e/directional-arrow-icons.spec.ts','tests/e2e/editor-menu.spec.ts','tests/e2e/block-structure-keys.spec.ts','tests/e2e/journal-feed-layout.spec.ts','tests/e2e/browser-worker.spec.ts','tests/desktop/project-journals.spec.ts','tests/parity/editor-ui.test.ts',
  ...['pre-implementation-gate-original.json','pre-implementation-gate.json','r1-pre-implementation-gate.json','pre-review.md','r1-pre-review.md','machine-pre.log','r1-machine-pre.log','preserved-dependencies.json','scope-repair-r1.md','scope-exception-r1.json','day-page-layout-original.spec.ts','reference.json','unit-card.html','handoff.md','post-review-candidate-start.json','post-review-original-pre-implementation-gate.json','post-review-preservation-initial.json','post-review-preservation-final.json','post-review-final-audit.mjs','post-review-audit.mjs','post-review.md','post-review-record.mjs','post-review-validation.log','post-review-all-validation.log','post-review-phase-audit.log','openspec-verify-technical.md','closure-protocol.md','unit-focused-red.log','browser-red.log','paragraphs-red.log','browser-initial.log','overflow-diagnosis.log','overflow-root-cause.md','paragraph-rendering-regression.md','day-layout-original-red.log','unit-final-green.log','browser-final.log','bdd-final.log','r1-browser-green.log','browser-regressions-final.log','parity.log','verify-r1-final.log','desktop-build.log','desktop-regressions.log','live-desktop-final.log','live-desktop-result.json','check-live-desktop.mjs','live-basic-blocks.png','browser-cases.png','environment-root-cause.md','acceptance-scheduling-root-cause.md','verify.log','browser-regressions.log','pre-post-machine-audit.log','specs-r1-final.log'].map(name=>`${evidence}/${name}`),
];
for(const path of direct)reviewedArtifacts[path]=hash(path);
const report={
  gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',testFixModel:'GPT-6 (Codex, frontier model family)',changeName:'refine-basic-editing-blocks',phase:'07',reviewSession:'basic-blocks-post-fresh-read-only-2026-10-17-root-basic_blocks_post',reviewedAt:new Date().toISOString(),baseCommit:'d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51',
  preconditions:[
    'Distinct fresh read-only POST context; honest frontier-family identity; no implementation/test/plan/control edits by reviewer.',
    'Original behavioral PRE plus supplemental exact-one-file R1 PRE and both actual machine PRE checkpoints PASS; original evidence preserved.',
    'Active Phase07 VERIFICATION; production frozen; base/pin/reference exact; next phase and operational archive remain false.',
    'Genuine related unit/browser RED precedes production; overflow/paragraph regression RED precedes fixes; historical layout unmodified RED precedes authorized retarget.',
    'All implementation/test prerequisites PASS; technical OpenSpec requirements/scenarios/design verification completed; only self-referential process task3.3 pending.'
  ],
  reviewedArtifacts,
  verification:[
    {command:'pnpm test tests/unit/basic-block-presentation.test.ts tests/unit/basic-block-view.test.tsx',status:'PASS',tests:9,evidence:`${evidence}/unit-final-green.log`},
    {command:'pnpm test:bdd --tags @basic-journal-blocks',status:'PASS',scenarios:2,steps:6,evidence:`${evidence}/bdd-final.log`},
    {command:'pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts tests/e2e/day-page-layout.spec.ts --retries=0',status:'PASS',tests:10,evidence:`${evidence}/r1-browser-green.log`},
    {command:'pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/directional-arrow-icons.spec.ts tests/e2e/journal-feed-layout.spec.ts tests/e2e/block-structure-keys.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/browser-worker.spec.ts --retries=0',status:'PASS',tests:71,evidence:`${evidence}/browser-regressions-final.log`},
    {command:'pnpm test:parity',status:'PASS',tests:41,evidence:`${evidence}/parity.log`},
    {command:'pnpm verify',status:'PASS',files:143,tests:624,environment:{VITEST_MAX_WORKERS:'2'},evidence:`${evidence}/verify-r1-final.log`},
    {command:'pnpm build:desktop',status:'PASS',evidence:`${evidence}/desktop-build.log`},
    {command:'pnpm test:desktop tests/desktop/project-journals.spec.ts --retries=0',status:'PASS',tests:3,evidence:`${evidence}/desktop-regressions.log`},
    {command:`node --require ./scripts/windows-user-info-shim.cjs --import tsx ${evidence}/check-live-desktop.mjs`,status:'PASS',evidence:`${evidence}/live-desktop-result.json`,revisionBefore:107,revisionAfter:107,rendererCommands:0},
    {command:'pnpm exec openspec validate refine-basic-editing-blocks --strict',status:'PASS',independentlyExecuted:true,evidence:`${evidence}/post-review-validation.log`},
    {command:'pnpm exec openspec validate --all --strict',status:'PASS',items:31,independentlyExecuted:true,evidence:`${evidence}/post-review-all-validation.log`},
    {command:'pnpm check:phase-gate',status:'PASS',independentlyExecuted:true,evidence:`${evidence}/post-review-phase-audit.log`},
    {command:`node ${evidence}/post-review-final-audit.mjs`,status:'PASS',independentlyExecuted:true,unchangedHistoricalFiles:8167,authorizedExistingTestExceptions:1,evidence:`${evidence}/post-review-preservation-final.json`},
    {command:'Technical OpenSpec implementation/behavior verification (qualified; process closure pending)',status:'PASS',requirements:10,scenarios:32,evidence:`${evidence}/openspec-verify-technical.md`},
  ],
  parity:'PASS',parityQualification:'Existing pinned corpus passes without changes. Journal visuals are an explicit operator-selected extension; existing test-double evidence is not upstream UI compatibility.',
  openSpecVerify:'PASS',openSpecVerifyScope:'Technical implementation/behavior, 10 requirements and 32 scenarios; full task completion is not claimed.',machineGate:'PASS',machineGateScope:'Independently executed safe audit before POST. Actual transition pnpm phase:post must follow this report.',
  archiveAllowed:true,archiveAllowedMeaning:'Technical POST eligibility required by machine schema only; does not authorize operational archive.',operationalArchiveAllowed:false,nextPhaseAllowed:false,
  closureStatus:'PENDING_ACTUAL_MACHINE_POST_AND_FINAL_TASK_COMPLETENESS_AUDIT',pendingTask:'3.3',tasksComplete:8,tasksTotal:9,
  postconditions:[
    'No blocking technical implementation finding; all four production files and five new test/BDD files remain exact to independent original POST-start freeze.',
    'R1 first two journal tests byte-exact; full old gutter test bodies exact after only authorized labels and fixture/navigation substitutions; all8167 other original dependencies exact.',
    'All final required implementation tests, desktop checks, parity, full verify, boundaries/typecheck/spec/audit pass with original failures retained and no expectation/baseline/seed weakening.',
    'Original and R1 PRE fingerprints valid, no uncovered inventory path, frozen base/upstream/reference unchanged, canonical specs unchanged.',
    'Actual machinePOST remains to run; then task3.3 may complete, final9/9 OpenSpec verification and separate fresh read-only closure audit must follow.',
    'Operational archive remains false due control/config committed-fixture requirement; no commit, sync, archive or next phase is authorized.'
  ],
  limitations:['Only reviewer-owned strict/audit/hash checks were independently executed; acceptance UI/unit/parity/desktop logs were inspected rather than rerun in competition.','Exact serving model identifier unavailable.','Full workflow completion is pending task3.3 actual gate and final closure audit; technical PASS is not final task/archive readiness.']
};
writeFileSync(`${evidence}/post-implementation-gate.json`,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({technicalPost:report.gateStatus,artifacts:Object.keys(reviewedArtifacts).length,closureStatus:report.closureStatus,operationalArchiveAllowed:report.operationalArchiveAllowed}));
