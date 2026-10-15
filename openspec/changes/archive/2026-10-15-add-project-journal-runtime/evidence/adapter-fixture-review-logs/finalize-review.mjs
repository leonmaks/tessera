import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const root='openspec/changes/add-project-journal-runtime';
const evidence=`${root}/evidence`;
const snapshots=`${evidence}/adapter-fixture-review-snapshots`;
const logs=`${evidence}/adapter-fixture-review-logs`;
const read=p=>readFileSync(p,'utf8');
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const requireTrue=(condition,message)=>{if(!condition)throw new Error(message);};
const artifacts={}; const preservation=[];
const prior=JSON.parse(read(`${evidence}/pre-before-adapter-fixture.json`));
requireTrue(prior.gateStatus==='PASS' && prior.reviewSession==='/root/runtime_pre_repair','Prior admission identity/status');
const changedPrior=Object.entries(prior.reviewedArtifacts).filter(([p,h])=>!existsSync(p)||hash(p)!==h).map(([p])=>p);
requireTrue(JSON.stringify(changedPrior)===JSON.stringify(['tests/unit/browser-graph-adapter.test.ts']),`Unexpected prior changes: ${changedPrior}`);
preservation.push({priorArtifactCount:Object.keys(prior.reviewedArtifacts).length,changedPriorArtifacts:changedPrior,reason:'One reviewed new adapter fixture primitive repaired; every other prior fingerprint preserved.'});
for(const [p,h] of Object.entries(prior.reviewedArtifacts)) if(p!==changedPrior[0]) artifacts[p]=h;
const closed=JSON.parse(read(`${evidence}/prerequisite-preservation.json`));
const closedMismatch=Object.entries(closed).filter(([p,h])=>!existsSync(p)||hash(p)!==h).map(([p])=>p);
requireTrue(Object.keys(closed).length===302 && !closedMismatch.length,'Closed prerequisite mismatch');
preservation.push({manifest:'prerequisite-preservation.json',entries:302,mismatches:closedMismatch});
const originals=JSON.parse(read(`${evidence}/handoff-original-sources.json`));
const originalSnapshotMismatch=Object.entries(originals).filter(([p,h])=>hash(`${evidence}/handoff-source-snapshots/${p}`)!==h).map(([p])=>p);
const changedLive=Object.entries(originals).filter(([p,h])=>hash(p)!==h).map(([p])=>p);
requireTrue(!originalSnapshotMismatch.length && JSON.stringify(changedLive)===JSON.stringify(['packages/graph-db/src/index.ts','packages/graph-db/package.json']),'Original live/snapshot scope drift');
preservation.push({manifest:'handoff-original-sources.json',entries:17,originalSnapshotMismatches:originalSnapshotMismatch,changedLive,reason:'Only previously PRE-admitted Node binding and additive exports differ; all original snapshots preserved.'});
const initial=JSON.parse(read(`${evidence}/pre-tdd-initial-fail.json`));
requireTrue(initial.gateStatus==='FAIL','Original FAIL overwritten');
const immutable=Object.entries(initial.reviewedArtifacts).filter(([p])=>p.includes('/pre-implementation-review-snapshots/'));
requireTrue(immutable.every(([p,h])=>hash(p)===h),'Initial FAIL snapshots changed');
preservation.push({initialFailStatus:'FAIL',initialSnapshots:immutable.length,changedInitialSnapshots:[]});
const oldFixture=read(`${evidence}/adapter-fixture-before-repair.test.ts.snapshot`);
const newFixture=read('tests/unit/browser-graph-adapter.test.ts');
const oldLine="await graph.transact({ operationId: id(), source: 'editor', assertions: [{ kind: 'fact.set', entity: uuid, attribute: ':outliner/content', value: 'Новая версия' }] });";
requireTrue(oldFixture.split(oldLine).length===2 && oldFixture.replace(oldLine,oldLine.replace('fact.set','fact.replace'))===newFixture,'Fixture has additional changes');
preservation.push({fixtureOnlyChange:'fact.set -> fact.replace in simulated post-adoption title edit',allAssertionsBytePreserved:true});
const feature=read(`${root}/tdd/deferred-admission/project-journals.feature`);
let examples=0,outline=false,table=false,header=false;
for(const line of feature.split(/\r?\n/)){if(/^\s*Scenario(?: Outline)?:/.test(line)){outline=/Scenario Outline:/.test(line);table=false;if(!outline)examples++;}if(/^\s*Examples:/.test(line)){table=true;header=false;}if(table&&/^\s*\|/.test(line)){if(header)examples++;else header=true;}}
requireTrue(hash(`${root}/tdd/deferred-admission/project-journals.feature`)===hash('tests/bdd/features/project-journals.feature') && examples===71 && (feature.match(/^\s*Scenario(?: Outline)?:/gm)||[]).length===60,'Original feature altered');
preservation.push({originalFeatureByteExact:true,declarations:60,examples:71,PJ18AssertionsPreservedByUnchangedPriorFingerprints:true});
const head=execFileSync('git',['-c','core.fsmonitor=false','rev-parse','HEAD'],{encoding:'utf8'}).trim();
requireTrue(head==='ff007f57ceb98d8781077014dafb220474541412','Frozen HEAD moved');
const control=read('docs/phase-control/CURRENT_PHASE.md');
requireTrue(control.includes('PHASE_STATUS: PLANNING')&&control.includes('NEXT_PHASE_ALLOWED: false')&&control.includes('ARCHIVE_ALLOWED: false'),'Control not paused PLANNING');
requireTrue(read(`${evidence}/phase-pre-pass.log`).includes('GATE_STATUS: PASS'),'Prior machine PRE evidence absent');
const absent=['packages/domain/src/workspace-protocol.ts','packages/graph-worker/src/portable-editor-runtime.ts','packages/graph-worker/src/browser-editor-runtime.ts','packages/graph-worker/src/project-journal-runtime.ts','packages/graph-worker/src/workspace-queries.ts','packages/graph-worker/src/workspace-order.ts','packages/graph-client/src/workspace-context.ts','apps/web/src/capture-intents.ts'];
requireTrue(absent.every(p=>!existsSync(p)),'Further production proceeded');
preservation.push({head,controlPlanning:true,nextPhaseAllowed:false,archiveAllowed:false,furtherProductionAbsent:absent});
const oldTree=`${evidence}/pre-repair-review-snapshots/`;
const currentPaths=Object.keys(prior.reviewedArtifacts).filter(p=>p.startsWith(oldTree)).map(p=>p.slice(oldTree.length));
currentPaths.push('packages/graph-db/src/sqlite-graph-core.ts','packages/graph-db/src/browser-graph.ts','packages/graph-db/src/browser-opfs.ts','openspec/specs/graph-data-model/spec.md','openspec/specs/transaction-engine/spec.md','openspec/specs/runtime-persistence/spec.md','openspec/specs/render-subscriptions/spec.md');
for(const p of new Set(currentPaths)){const target=`${snapshots}/${p}`;mkdirSync(dirname(target),{recursive:true});copyFileSync(p,target);artifacts[target]=hash(target);}
for(const p of ['pre-before-adapter-fixture.json','pre-before-adapter-fixture.md','phase-pre-pass.log','adapter-fixture-before-repair.test.ts.snapshot','adapter-fixture-root-cause.md','sql-adapter-focused-green.log','sql-adapter-focused.log','sql-core-focused-initial.log','sql-adapter-fixture-repair-green.log','sql-adapter-typecheck.log'])artifacts[`${evidence}/${p}`]=hash(`${evidence}/${p}`);
artifacts['tests/unit/browser-graph-adapter.test.ts']=hash('tests/unit/browser-graph-adapter.test.ts');
for(const name of readdirSync(logs)){const p=`${logs}/${name}`;artifacts[p]=hash(p);}
writeFileSync(`${logs}/preservation.json`,JSON.stringify(preservation,null,2)+'\n');artifacts[`${logs}/preservation.json`]=hash(`${logs}/preservation.json`);
for(const name of ['focused','typecheck','strict','boundaries'])requireTrue(read(`${logs}/${name}.exit.txt`).trim()==='0',`${name} failed`);
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',changeName:'add-project-journal-runtime',phase:'06',reviewSession:'/root/runtime_adapter_fixture_pre',
preconditions:[
'Fresh distinct read-only PRE repair review; reviewer wrote only primary PRE evidence and its own immutable evidence snapshots/logs. Honest GPT-6 Codex frontier family; precise serving identifier unavailable.',
'Frozen base/HEAD ff007f57ceb98d8781077014dafb220474541412 and pinned native baseline be800f171172c259d4dd942346e4d247a0783738 remain unchanged. Active phase06 is PLANNING, next/archive false; fresh actual machine PRE must precede further production.',
'Prior broad fresh PRE PASS and actual phase:pre PASS precede admitted SQLite core/Node binding/browser adoption implementation. Prior PASS and original R01-R04 FAIL reports/snapshots retained. This scoped review preserves the complete prior runtime admission, not just adapter scope.',
'Only one new test fixture operation primitive changed from additive fact.set to cardinality replacement fact.replace. Exact-source comparison proves every assertion/expected UUID/title/revision/reopen and other test source byte retained; original EAV behavior supports this repair.',
'Core comparison confirms unchanged base EAV SQL, validation, UUID allocation, replay fingerprints/conflict wording, assertion application, canonical reports/reads and post-commit listener isolation. Changes are the admitted synchronous SQL-port transaction wrappers, initial revision floor and Node binding/additive exports.',
'All302 closed prerequisite hashes match. All17 original source snapshots match; only admitted graph-db live index/package differ. Further worker/protocol/client/session production remains absent and prior fingerprints preserve its sources.',
'Active proposal/design/handoff/API scopes are unchanged; tasks differ from prior plan only by completed admission1.1 after recorded machine PRE. Task2.1 remains incomplete until full required parity passes. Original60 declarations/71 examples and PJ18 expectations remain preserved; UI is disabled.',
'Independent focused adapter/retained transaction/recovery/migration/foundation run PASS13 tests in5 files. Independent typecheck, strict OpenSpec30/0 and boundary checks PASS. Misnamed earlier green.log contains FAIL and remains qualified as FAIL.',
'Remaining intentional runtime TDD RED and prior native/browser RED do not constitute acceptance. No full verify/parity/OPFS/POST/archive claim. Full runtime exits, all retained parity, serial verify and separate fresh POST/machine POST remain mandatory.'
],reviewedArtifacts:artifacts,findings:[],preservation,
commands:[{command:'pnpm test tests/unit/browser-graph-adapter.test.ts tests/unit/transaction-engine.test.ts tests/unit/graph-db-recovery.test.ts tests/unit/graph-db-migrations.test.ts tests/unit/graph-db-foundation.test.ts',status:'PASS',exitCode:0,result:'13 tests in5 files; independent rerun'},{command:'pnpm typecheck',status:'PASS',exitCode:0},{command:'pnpm exec openspec validate --all --strict',status:'PASS',exitCode:0,result:'30 passed,0 failed'},{command:'pnpm check:boundaries',status:'PASS',exitCode:0}],
evidenceQualifications:['Scope is a PRE fixture-repair and continuation review; no POST approval.','Node SQLite-port adoption evidence is not actual OPFS browser acceptance.','Initial unsupported migration source FAIL and corrected allowed editor source are retained; no assertion change justified that production repair.','Do not change closed business semantics, native fixtures, assertion values, seeds, limits or baseline merely to pass.'],
requiredNextStep:'Run fresh actual machine PRE with this evidence in PLANNING before further implementation. Continue the complete previously admitted runtime scope regression-first. Task2.1 needs actual full parity; phase closure needs all exits, actual OPFS/desktop, full parity/serial verify, OpenSpec Verify, fresh POST and actual machine POST. Keep next/archive disabled until their explicit checkpoints.'};
const md=`# Fresh runtime adapter fixture PRE repair review — PASS\n\nReviewer: GPT-6 Codex frontier model family, precise serving identifier unavailable; fresh read-only session \`/root/runtime_adapter_fixture_pre\`. Active change \`add-project-journal-runtime\`, phase06. Frozen base/HEAD \`ff007f57ceb98d8781077014dafb220474541412\` and native pin \`be800f171172c259d4dd942346e4d247a0783738\` are retained. Control is PLANNING; next/archive false.\n\nThe one repaired fixture previously used additive \`fact.set\` while asserting a replacement title. The preserved original engine and current core distinguish set from replace. Exact-source comparison proves only that simulated post-adoption edit changed to \`fact.replace\`; all UUID/title/revision8→9/reopen assertions and every other source byte are unchanged. This repairs the stimulus without changing expected outcomes or production semantics. The misnamed earlier sql-adapter-focused-green.log still records FAIL; its actual status and the unsupported migration-source failure remain retained.\n\nReviewed the current extracted core against the immutable original index. Base schema, assertion validation/application, UUID allocation, replay fingerprint/conflict contract, canonical reports/reads, listener isolation and migration progression are retained. SQL effects now enter the admitted synchronous transaction port; Node and browser adapters supply BEGIN/COMMIT/ROLLBACK. The initial revision floor is confined to admitted browser adoption. Package exports are additive; no dependency/schema-version changes. Browser adoption uses canonical UUID/content facts, exact title bytes, an atomic fact/marker commit and retained old tables. Actual OPFS integration and recovery remain later exit requirements.\n\nAll302 closed prerequisite hashes match. All17 original source snapshots match. The only changed original live files are the expressly admitted graph-db index/package. Prior PRE artifacts all retain their hashes except the one directly fingerprinted repaired adapter test. Original R01–R04 FAIL and prior broad PRE PASS are preserved. The existing phase-pre-pass.log records actual machine PRE PASS before initial production; tasks only check admission1.1 and leave2.1 open. No worker/domain protocol/client/session/UI production has proceeded. The exact current plans and control/core/adapters were frozen in this review's new snapshot tree; future mutable production/control/tasks and primary POST are not direct fingerprints.\n\nIndependent focused execution passed13 tests in5 files, including retained transaction/recovery/migration/foundation tests. Independent typecheck PASS, strict OpenSpec30/0 PASS and architecture boundaries PASS. No machine transition was run by this reviewer. Full original60 declarations/71 examples are byte-exact; unchanged prior test fingerprints preserve PJ18 assertions. Remaining runtime TDD and native/browser RED stay qualified as admission evidence. No full parity, verify, POST, task2.1 completion, archive or UI acceptance is claimed.\n\nPRE PASS for the fixture repair and continuation of the **complete previously admitted runtime scope**, subject to a fresh actual machine PRE in PLANNING before any further production edit. This is a scoped continuation review, not a replacement of the prior full admission. All single-owner, typed RPC, receipt/no-op/replay, Datalog, candidate validation, client-generation, session-recovery and bounded previous-phase repair constraints remain mandatory. Full parity and all phase exits must pass before fresh POST/machine POST and archive; next phase remains disabled. Only review evidence was written.\n`;
writeFileSync(`${evidence}/pre-implementation-review.md`,md);
writeFileSync(`${evidence}/pre-implementation-gate.json`,JSON.stringify(report,null,2)+'\n');
for(const [p,h] of Object.entries(artifacts))requireTrue(hash(p)===h,`Final stale fingerprint ${p}`);
console.log(JSON.stringify({gateStatus:'PASS',artifacts:Object.keys(artifacts).length,preservation,JSON:{path:`${evidence}/pre-implementation-gate.json`,sha256:hash(`${evidence}/pre-implementation-gate.json`)},markdown:{path:`${evidence}/pre-implementation-review.md`,sha256:hash(`${evidence}/pre-implementation-review.md`)}},null,2));
