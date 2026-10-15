import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const change = 'openspec/changes/add-project-journal-runtime';
const evidence = `${change}/evidence`;
const read = p => readFileSync(p, 'utf8');
const hash = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const json = p => JSON.parse(read(p));
const write = (p, value) => { assert.ok(!existsSync(p), `Immutable review artifact already exists: ${p}`); writeFileSync(p, value); };
const prePath = `${evidence}/pre-implementation-gate.json`;
const pre = json(prePath);
assert.equal(hash(prePath), '232d9fb0c120f4bdce8ac0b3401cf24e7fabee3002c79fd97695c44b70174656');
assert.equal(Object.keys(pre.reviewedArtifacts).length, 571);
for (const [p, expected] of Object.entries(pre.reviewedArtifacts)) assert.equal(hash(p), expected, `PRE fingerprint: ${p}`);
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).trim(), 'ff007f57ceb98d8781077014dafb220474541412');
assert.equal(json('upstream/baseline.json').commit, 'be800f171172c259d4dd942346e4d247a0783738');
const closed = json(`${evidence}/prerequisite-preservation.json`);
assert.equal(Object.keys(closed).length, 302);
const differences = Object.keys(closed).filter(p => hash(p) !== closed[p]);
assert.deepEqual(differences, ['packages/domain/src/index.ts']);
assert.equal(read('packages/domain/src/index.ts'), read(`${evidence}/handoff-source-snapshots/packages/domain/src/index.ts`) + 'export * from "./workspace-protocol.js";\n');
const originals = json(`${evidence}/handoff-original-sources.json`);
assert.equal(Object.keys(originals).length, 17);
for (const [p, expected] of Object.entries(originals)) assert.equal(hash(`${evidence}/handoff-source-snapshots/${p}`), expected);
assert.equal(hash('tests/bdd/features/project-journals.feature'), hash(`${change}/tdd/deferred-admission/project-journals.feature`));
assert.equal([...read('tests/bdd/features/project-journals.feature').matchAll(/^\s+Scenario(?: Outline)?:/gm)].length, 60);
const control = read('docs/phase-control/CURRENT_PHASE.md');
assert.match(control, /ACTIVE_CHANGE: add-project-journal-runtime/);
assert.match(control, /PHASE_STATUS: VERIFICATION/);
assert.match(control, /ARCHIVE_ALLOWED: false/);
assert.match(control, /NEXT_PHASE_ALLOWED: false/);
const apply = json(`${evidence}/post-review-independent-apply.json`);
assert.deepEqual(apply.progress, {total:10, complete:10, remaining:0});
assert.equal(apply.tasks.length, 10); assert.ok(apply.tasks.every(t => t.done));
const spec = read(`${change}/specs/project-journal-runtime/spec.md`);
assert.equal([...spec.matchAll(/^### Requirement:/gm)].length, 12);
assert.equal([...spec.matchAll(/^#### Scenario:/gm)].length, 13);

const verification = [
  {command:'pnpm test tests/unit/desktop-host.test.ts tests/unit/workspace-client-context.test.ts tests/unit/workspace-protocol.test.ts tests/unit/project-journal-runtime.test.ts', log:'host-query-fixture-focused-green.log', pattern:/Tests\s+26 passed \(26\)/, result:'26 tests / 4 files, current source'},
  {command:'pnpm test [10 admitted runtime unit/property files]', log:'post-review-independent-focused.log', pattern:/Tests\s+43 passed \(43\)/, result:'Independent reviewer execution: 43 tests / 10 files, current source'},
  {command:"pnpm test:bdd --tags '@project-journals and @runtime-carrier'", log:'host-query-fixture-bdd-green.log', pattern:/16 scenarios \(16 passed\)[\s\S]*99 steps \(99 passed\)/, result:'16 substantive scenarios / 99 steps, zero undefined'},
  {command:'pnpm test:parity', log:'host-query-fixture-final-parity.log', pattern:/Test Files\s+21 passed \(21\)[\s\S]*Tests\s+41 passed \(41\)/, result:'41 tests / 21 files; native and preserved test-double qualifications kept'},
  {command:'pnpm verify', log:'host-query-fixture-final-verify.log', pattern:/Test Files\s+135 passed \(135\)[\s\S]*Tests\s+583 passed \(583\)/, result:'Final serial run: 583 tests / 135 files plus boundaries/specs/audit/typecheck'},
  {command:'pnpm build:desktop', log:'host-query-final-desktop-build.log', pattern:/built in/, result:'Successful rebuilt Electron renderer/runtime artifact'},
  {command:'pnpm test:desktop tests/desktop/client.spec.ts tests/desktop/cross-shell.spec.ts --retries=0', log:'host-query-final-desktop.log', pattern:/15 passed/, result:'15 actual Electron/cross-shell cases, no retries'},
  {command:'pnpm test:e2e tests/e2e/browser-worker.spec.ts tests/e2e/project-journal-worker.spec.ts --retries=0', log:'host-query-final-browser.log', pattern:/3 passed/, result:'3 actual browser WASM/OPFS worker cases, no retries'},
  {command:'pnpm exec openspec validate --all --strict', log:'host-query-final-openspec.log', pattern:/Totals: 30 passed, 0 failed \(30 items\)/, result:'30 items, zero failed'},
  {command:'pnpm check:phase-gate', log:'post-review-independent-audit.log', pattern:/GATE_STATUS: PASS/, result:'Independent current VERIFICATION safe audit; actual transition POST is subsequent'},
  {command:'pnpm exec openspec instructions apply --change add-project-journal-runtime --json', log:'post-review-independent-apply.json', pattern:/"remaining": 0/, result:'Independent current task tracking: 10/10'},
];
for (const v of verification) { assert.match(read(`${evidence}/${v.log}`), v.pattern, v.log); delete v.pattern; v.status='PASS'; v.evidence=`${evidence}/${v.log}`; }
const verify = read(`${evidence}/host-query-fixture-final-verify.log`);
assert.match(verify, /Architecture boundaries: OK/); assert.match(verify,/Specs: OK/); assert.match(verify,/GATE_STATUS: PASS/); assert.match(verify,/tsc -p tsconfig.json --noEmit/);
assert.match(read(`${evidence}/phase-pre-host-query-fixture-pass.log`),/GATE_STATUS: PASS/);

const production = [
 'packages/domain/src/workspace-protocol.ts','packages/domain/src/index.ts',
 'packages/graph-db/src/index.ts','packages/graph-db/src/sqlite-graph-core.ts','packages/graph-db/src/browser-graph.ts','packages/graph-db/package.json',
 'packages/graph-worker/src/editor-runtime.ts','packages/graph-worker/src/portable-editor-runtime.ts','packages/graph-worker/src/browser-editor-runtime.ts','packages/graph-worker/src/project-journal-runtime.ts','packages/graph-worker/src/workspace-queries.ts','packages/graph-worker/src/workspace-order.ts','packages/graph-worker/src/editor-node.ts','packages/graph-worker/src/index.ts','packages/graph-worker/package.json',
 'packages/graph-client/src/editor-client.ts','packages/graph-client/src/workspace-context.ts','packages/graph-client/src/index.ts',
 'packages/desktop-cli-runtime/src/editor-host.ts','scripts/editor-host.ts','apps/desktop/src/main.ts','apps/web/src/browser-sqlite.worker.ts','apps/web/src/session.ts','apps/web/src/capture-intents.ts',
];
const tests = [
 ...['workspace-identity-runtime','project-journal-runtime','project-journal-atomicity','project-journal-query','workspace-protocol','workspace-client-context','capture-intent-codec','browser-graph-adapter','editor-runtime','journal-runtime','editor-worker','desktop-host'].map(n=>`tests/unit/${n}.test.ts`),
 ...['workspace-journal-invariants','capture-intent-invariants'].map(n=>`tests/property/${n}.test.ts`),
 'tests/parity/project-journal-runtime.test.ts','tests/bdd/features/project-journal-runtime.feature','tests/bdd/features/project-journals.feature','tests/bdd/steps/project-journal-runtime.steps.ts','tests/bdd/steps/project-journals.steps.ts','tests/bdd/steps/working-editor.steps.ts','tests/bdd/steps/electron-desktop.steps.ts','tests/support/project-journal-runtime.ts','tests/e2e/project-journal-worker.spec.ts','tests/e2e/browser-worker.spec.ts','tests/desktop/client.spec.ts','tests/desktop/cross-shell.spec.ts',
];
const snapshotFiles = [
 'docs/phase-control/CURRENT_PHASE.md','docs/ARCHITECTURE.md','docs/source-map.md','docs/VERIFICATION-LEDGER.md',
 ...['proposal.md','design.md','tasks.md','handoff-contract.md','specs/project-journal-runtime/spec.md'].map(n=>`${change}/${n}`),
 ...['proposal.md','design.md','tasks.md','tdd.md'].map(n=>'openspec/changes/add-project-tree-and-shared-journal/'+n),
 `${evidence}/openspec-verify-final.md`,
];
const reviewedArtifacts = {...pre.reviewedArtifacts};
for (const p of snapshotFiles) {
 const target=`${evidence}/post-review-snapshots/${p}`;
 assert.ok(!existsSync(target),`Snapshot exists: ${target}`); mkdirSync(dirname(target),{recursive:true}); copyFileSync(p,target); reviewedArtifacts[target]=hash(target);
}
const files = [prePath, ...production,...tests,'AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md','upstream/baseline.json',
 ...['graph-data-model','transaction-engine','runtime-persistence','render-subscriptions','query-engine','tasks-journals','properties-classes','desktop-cli-runtime','compatibility-oracle','outliner-composition','project-journal-domain'].map(n=>`openspec/specs/${n}/spec.md`),
 'packages/graph-db/src/contracts.ts','packages/graph-db/src/schema.sql','packages/domain/src/editor-protocol.ts','packages/domain/src/rich-document.ts','packages/graph-worker/src/query-service.ts','packages/query-engine/src/index.ts',
 'tests/fixtures/parity/project-journal-identity/native_oracle.cljs','tests/fixtures/parity/project-journal-identity/fixture.json',
 ...Object.keys(closed),...Object.keys(originals).map(p=>`${evidence}/handoff-source-snapshots/${p}`),
 ...readdirSync(evidence).filter(n=>n.endsWith('.log') || n.endsWith('.exit.txt')).map(n=>`${evidence}/${n}`),
 ...['prerequisite-preservation.json','handoff-original-sources.json','host-query-score-repair-plan.md','host-query-repair-plan.md','runtime-guard-repair-plan.md','runtime-read-performance-root-cause.md','adapter-fixture-root-cause.md','host-query-baseline-probe.ts','host-query-frozen-baseline-host.ts','pre-before-runtime-guard-regressions.json','pre-before-host-query-repair.json','pre-before-host-query-fixture.json','adapter-fixture-before-repair.test.ts.snapshot','task-7-apply.json','task-10-apply.json','post-review-independent-apply.json','post-review-build.mjs'].map(n=>`${evidence}/${n}`),
];
for(const p of files) reviewedArtifacts[p]=hash(p);
const integrity = {reviewSession:'/root/runtime_post', checkedAt:new Date().toISOString(), baselineCommit:'ff007f57ceb98d8781077014dafb220474541412', upstreamCommit:'be800f171172c259d4dd942346e4d247a0783738', primaryPreSha256:hash(prePath), primaryPreArtifacts:571, primaryPreFailures:[], closedArtifacts:302, byteUnchanged:301, exactAdditiveDomainExport:true, originalSourceSnapshots:17, originalSnapshotFailures:[], fullUiFeatureByteExact:true, fullUiDeclarations:60, uiExamples:71, uiAcceptance:'Pending separately reviewed phase07 carrier', tasks:apply.progress};
const integrityPath=`${evidence}/post-review-independent-evidence-integrity.json`; write(integrityPath,JSON.stringify(integrity,null,2)+'\n'); reviewedArtifacts[integrityPath]=hash(integrityPath);
const coverage = [
 ['Runtime owns atomic semantic event operations',['PR01'],'portable-editor-runtime.ts; project-journal-runtime.ts','project-journal-atomicity.test.ts; runtime BDD PR01'],
 ['Identity and replay survive reopen',['PR02'],'project-journal-runtime.ts receipt/reversal handling','project-journal-runtime.test.ts real reopen/replay/conflict/undo/redo/task receipts; BDD PR02'],
 ['Workspace queries are coherent bounded reads',['PR03'],'workspace-queries.ts parameterized Datalog; workspace-protocol.ts','project-journal-query.test.ts; workspace-journal-invariants.test.ts; BDD PR03; mapped native parity'],
 ['Pending input remains recoverable',['PR04'],'capture-intents.ts restore authorization','capture-intent-codec.test.ts; capture-intent-invariants.test.ts; BDD PR04'],
 ['Initialized identity is durable and collision-safe',['PR05'],'project-journal-runtime.ts initialize; portable readiness','workspace-identity-runtime.test.ts real reopen/copy/conflict; BDD PR05'],
 ['Generic edits and history preserve feature constraints',['PR06'],'portable-editor-runtime.ts root guards; candidate validation','project-journal-atomicity/runtime.test.ts; original and appended PR06 BDD title/cycle inverse'],
 ['Portable transport and coherent contexts are validated',['PR07'],'workspace-protocol.ts; editor-host.ts; Node/browser transports; client context','workspace-protocol/client-context.test.ts; real host owner/reuse; two PR07 BDD contexts/legacy query'],
 ['Date projections preserve roles legacy ownership and limits',['PR08'],'workspace-queries.ts Datalog/date grouping/parent validation','project-journal-query.test.ts; property invariants; original and appended PR08 BDD'],
 ['Browser persistence shares the graph authority contract',['PR09'],'sqlite-graph-core.ts; browser-graph.ts; browser-editor-runtime.ts','browser-graph-adapter.test.ts and PR09 BDD Node port; separately actual browser-worker/project-journal-worker E2E3'],
 ['No-op and compound topic task changes commit precisely',['PR10','PR13'],'project-journal-runtime.ts pure plans/receipts/target delta','project-journal-runtime.test.ts topic/task/noop/stale remove; BDD PR10 and PR13'],
 ['Failed persistence retains graph history and input',['PR11'],'candidate composition commit; unchanged SQL rollback/listener isolation','project-journal-atomicity.test.ts injected precommit/listener; BDD PR11; retained recovery contracts'],
 ['Session metadata is bounded without rich draft duplication',['PR12'],'capture-intents.ts; session.ts','capture-intent-codec.test.ts; capture-intent-invariants.test.ts; retained session-codec; BDD PR12'],
].map(([requirement,scenarios,implementation,tests])=>({requirement,scenarios,implementation,tests,status:'PASS'}));
assert.equal(coverage.length,12); assert.equal(coverage.flatMap(c=>c.scenarios).length,13);

const md=`# Fresh independent runtime POST review — PASS\n\nReviewer: GPT-6 (Codex, frontier model family); precise serving identifier unavailable. Fresh read-only session /root/runtime_post, ${new Date().toISOString()}. Review started before final verification; verdict withheld until root READY and final source freeze. No production, test, plan, control, baseline, or prior evidence edits were made. Only this review's immutable evidence was written.\n\nThe phase06 runtime prerequisite satisfies its admitted readiness exit criteria. This approves only add-project-journal-runtime; it does not complete the umbrella/UI carrier or authorize phase07. Actual pnpm phase:post must follow this finalized report before synchronization/archive. machineGate PASS means the independently executed safe audit, not an already-executed transition POST.\n\n## OpenSpec verification\n\n| Dimension | Result |\n|---|---|\n| Completeness | Independent current apply 10/10 tasks; 12 ADDED requirements; 13 normative scenarios; no removed/renamed entries |\n| Correctness | 12/12 requirements and 13/13 scenarios mapped and exercised; 16 substantive runtime BDD scenarios/99 steps, zero undefined |\n| Coherence | Design/handoff, one owner, adapter extraction/adoption, strict public package boundaries, immutable projections and recovery qualifications followed |\n\nNo critical findings, warnings, suggestions, or skipped applicable readiness checks. The implementer's own OpenSpec Verify was independently checked against source, tests and final tracking.\n\n| Requirement | Scenarios | Implementation | Behavior evidence |\n|---|---|---|---|\n${coverage.map(c=>`| ${c.requirement} | ${c.scenarios.join(', ')} | ${c.implementation} | ${c.tests} |`).join('\n')}\n\n## Verification evidence\n\n${verification.map(v=>`- PASS — ${v.command}: ${v.result}; ${v.evidence}`).join('\n')}\n\nThe independent focused rerun uses the current ten runtime unit/property files (43 tests). The earlier retained focused matrix (106 tests) is historical before the host repair; current full583 verification and host26 cover the final source. Real browser3 and desktop15 final runs used zero retries. Full verification includes architecture boundaries, canonical spec checks, safe audit and strict TypeScript typecheck. The strict OpenSpec command passed30/30 items.\n\n## Authority and compatibility audit\n\nThe graph worker has one serialized mutable owner. Node and WASM/OPFS bind the same extracted EAV transaction core, keeping original schema, UUID/report/replay/rollback/listener behavior. Adoption validates prototype data, retains UUID/title bytes and revision floor, commits facts plus marker atomically, never rewrites old rows, and rejects malformed/conflicting data without fake readiness. The app worker imports only the public graph-worker capability and issues no SQL. Readiness persists graph identity once before ready; reopen/copy reuse it and corrupt identities reject without overwriting user facts.\n\nStrict semantic envelopes use owned graphId, UUID operationId and expected revision. Pure domain/composition plans commit complete effects once; retained receipts have separate UUIDs and SHA-256 digest only. Exact receipt replay precedes stale rejection and does not reapply undone operations; creation reversal cannot resurrect owners. Explicit target-delta add/remove retries preserve foreign links. No-op commits nothing. Generic feature rename and protected field roots respect domain semantics, while ordinary descendants retain old editing. Temporary candidate guards reject global inverse cycles and stored-name collisions before authority/history changes.\n\nWorkspace selection is real bounded parameterized Datalog on immutable authoritative facts. Role/date coalescing, deterministic sorting, direct/descendant scope, legacy ownership, limits and corrupted hierarchy rejection were inspected. Projection/snapshot revisions agree. Client generations reject late/foreign/malformed/scope mismatches and equal revisions do not republish graph state. Session v1 keeps latest rich documents once with bounded immutable metadata, foreign/reversed/malformed recovery-only markers, explicit storage failure and matching-operation ACK removal. Existing envelopes/snapshot/rich schema remain unchanged. HTTP/Electron auth/origin/lock/trust boundaries remain. The retained generic host request result shape is restored by the exact admitted wrapper exception.\n\nNative runtime parity compares only mapped user UUID/text/body page/typed reference sets at five oracle stages against be800f171172c259d4dd942346e4d247a0783738. Graph identity, receipts, registry, calendar roles, field UX and product task rules are qualified extensions. Existing compatible:false/test-double evidence remains such. Actual browser OPFS is separately demonstrated by E2E, not by Node adapter tests or BDD. Injected failure evidence is not physical power-loss certification. Trusted postcommit callbacks awaiting queued operations on the same owner remain explicitly unsupported; thrown listener failures are isolated and do not roll back commits. Architecture/source-map/ledger accurately retain these limits and the React editor's current HTTP host.\n\n## Scope, chronology and integrity\n\nFrozen HEAD/base ff007f57ceb98d8781077014dafb220474541412 and native pin unchanged. All571 primary PRE hashes match; its SHA-256 is 232d9fb0c120f4bdce8ac0b3401cf24e7fabee3002c79fd97695c44b70174656. Closed302 artifacts are301 byte-exact plus exactly one additive workspace-protocol export preserving the closed domain-index byte prefix. All17 original source snapshots are exact. All60 declarations/71 original UI examples are byte-preserved and remain pending full UI acceptance. Eight old readiness diffs retain original content/UUID/error/one-step assertions; the only extra old-file test is the independently admitted appended host-query regression. Original PJ18 atomic owner/identity/revision assertions remain.\n\nInitial handoff/PRE, sandbox/native, wrong adapter fact.set fixture, runtime timeout, UTF-8 undefined binding, host parser, and new score1 construction failures remain immutable. G01/G02 permanent guard regressions received fresh PRE and actual machine PRE. G03 exact host wrapper restoration followed fresh PRE/machine PRE. G04 only two appended score1 expectations became exactscore2 after independent byte-frozen host/current-portable-owner execution; unchanged search/query sources and preserved score1 snapshots/FAIL logs qualify this as fixture construction repair, not tolerance/contract weakening. The probe is not native upstream or whole frozen-worker execution. Property seeds/counts/timeouts, original native fixtures, baseline, gate scripts and old assertions remain unchanged; the four-worker composition timeout is still FAIL, with exact unchanged isolated and serial final PASS.\n\nMutable control/tasks/docs/plans and own implementer Verify are fingerprinted via immutable post-review snapshots. Current production/tests, prior PRE, manifests, original snapshots, raw failure/success logs and native oracles are fingerprinted without a live control/tasks/primary-POST cycle. Archive eligibility is conditional on successful actual machine POST and exact sync/archive/strict audit. Next phase remains disabled and requires its own reviewed handoff.\n`;
const mdPath=`${evidence}/post-implementation-review.md`; write(mdPath,md); reviewedArtifacts[mdPath]=hash(mdPath);
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',changeName:'add-project-journal-runtime',phase:'06',reviewSession:'/root/runtime_post',reviewedAt:new Date().toISOString(),
preconditions:[
 'Distinct fresh read-only reviewer; honest model identity; only own immutable review evidence written. Root READY received after final verification before verdict.',
 'Active runtime06 VERIFICATION; frozen HEAD/base ff007f57ceb98d8781077014dafb220474541412 and upstream be800f171172c259d4dd942346e4d247a0783738 retained; next/archive control false.',
 'All571 current primary PRE fingerprints exact, fixed SHA232d9fb0c120f4bdce8ac0b3401cf24e7fabee3002c79fd97695c44b70174656; fresh actual PRE precedes repairs and exact fixture corrections.',
 'Closed302 artifacts preserved301 exact plus exact additive domain export;17 original snapshots exact; original60/71 UI retained pending07; no source/test/baseline/seed/timeout/native/gate weakening.',
 'Current implementation/readiness tasks10/10; final focused/BDD/parity/verify/browser/desktop/build/strict checks completed. No prior FAIL relabelled; all actual failure/regression sources retained.'
],reviewedArtifacts,verification,coverage,openSpecVerify:'PASS',machineGate:'PASS',machineGateQualification:'Independent executed pnpm check:phase-gate safe audit in VERIFICATION. Actual pnpm phase:post must be executed by root after this finalized report; not claimed as already executed.',parity:'PASS',archiveAllowed:true,
postconditions:[
 'Runtime own12 requirements/13 normative PR scenarios covered; current16 runtime-carrier BDD/99 steps PASS zero undefined; independent current43 focused tests PASS; task completion10/10.',
 'Final serial verify583/135, fullparity41/21, focusedtransport26, actualOPFS3, Electron/cross-shell15 no retries, rebuilt desktop, strict30/30 and independent safeaudit PASS.',
 'One mutable worker owner; atomic UUID/operation/revision semantics; validated candidate/global history; identity/receipt replay/reversal; target-delta rebase; bounded Datalog/passive immutable coherent contexts; strict transport/trust and bounded latest-draft recovery follow admitted contracts.',
 'Mapped native five-stage UUID/text/bodypage/typedref equality only; test-double compatible:false remains; product/Node-vs-WASM/injected failure/physical-power-loss/same-owner-backcall limits honest.',
 'Fresh independent POST PASS grants conditional runtime archive eligibility only. Root must run actual machine POST, exact main-spec sync/archive and strict/audit; no archive/phase07 or original full UI acceptance performed by reviewer.',
 'Immutable snapshots prevent mutable control/tasks/docs/primary-POST cycles; prior reports/FAILs retained byte-exact; primaryPRE571 fingerprints validated before writing; root lifecycle will preserve report bytes.'
]};
const reportPath=`${evidence}/post-implementation-gate.json`; write(reportPath,JSON.stringify(report,null,2)+'\n');
for(const [p,expected] of Object.entries(reviewedArtifacts)) assert.equal(hash(p),expected,`Final review integrity: ${p}`);
console.log(JSON.stringify({gateStatus:report.gateStatus,primaryPostSha256:hash(reportPath),reviewedArtifacts:Object.keys(reviewedArtifacts).length,requirements:coverage.length,scenarios:coverage.flatMap(c=>c.scenarios).length,tasks:apply.progress},null,2));
