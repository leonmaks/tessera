import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
const change = 'openspec/changes/add-project-journal-runtime', evidence = `${change}/evidence`;
const snapshots = `${evidence}/host-query-fixture-pre-review-snapshots`;
const read = p => readFileSync(p, 'utf8');
const hashBytes = b => createHash('sha256').update(b).digest('hex');
const hash = p => hashBytes(readFileSync(p));
const assert = (v, message) => { if (!v) throw new Error(message); };
const artifacts = {}, proof = {};
const prior = JSON.parse(read(`${evidence}/pre-before-host-query-fixture.json`));
assert(prior.gateStatus === 'PASS' && prior.reviewSession === '/root/runtime_host_query_pre', 'Historical complete host PRE identity');
assert(Object.keys(prior.reviewedArtifacts).length === 468, 'Historical admission artifact count');
for (const [p,h] of Object.entries(prior.reviewedArtifacts)) {
  assert(existsSync(p) && hash(p) === h && readFileSync(p).length > 0, `Historical admission drift: ${p}`);
  assert(p !== `${evidence}/pre-implementation-gate.json` && p !== `${evidence}/pre-implementation-review.md`, 'Primary review dependency cycle');
  if (p.includes('/evidence/')) artifacts[p] = h;
  else { const target = `${snapshots}/${p}`; mkdirSync(dirname(target), { recursive:true }); copyFileSync(p,target); artifacts[target] = hash(target); }
}
proof.previousAdmission = { artifacts:468, allFingerprintsExact:true, completeRuntimeAdmissionContinued:true };
const closed = JSON.parse(read(`${evidence}/prerequisite-preservation.json`));
const drift = Object.entries(closed).filter(([p,h]) => !existsSync(p) || hash(p) !== h).map(([p]) => p);
assert(Object.keys(closed).length === 302 && JSON.stringify(drift) === JSON.stringify(['packages/domain/src/index.ts']), 'Closed prerequisite preservation');
const index = read('packages/domain/src/index.ts'), exportLine = 'export * from "./workspace-protocol.js";';
assert(index.split(exportLine).length === 2 && hashBytes(Buffer.from(index.replace(exportLine+'\r\n','').replace(exportLine+'\n',''))) === closed['packages/domain/src/index.ts'], 'Domain exact additive export');
proof.closedPrerequisites = { total:302, byteExact:301, exactlyOneAdditiveDomainExport:true };
const originals = JSON.parse(read(`${evidence}/handoff-original-sources.json`));
assert(Object.keys(originals).length === 17 && Object.entries(originals).every(([p,h]) => hash(`${evidence}/handoff-source-snapshots/${p}`) === h), 'Original source snapshots');
proof.originalSources = { count:17, byteExact:true };
const base = 'ff007f57ceb98d8781077014dafb220474541412';
assert(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim() === base, 'Frozen HEAD');
const host = 'packages/desktop-cli-runtime/src/editor-host.ts';
const frozenHost = execFileSync('git',['show',`${base}:${host}`]);
assert(frozenHost.equals(readFileSync(`${evidence}/host-query-frozen-baseline-host.ts`)), 'Baseline host is not byte-exact gitshow');
proof.baselineHostSHA256 = hashBytes(frozenHost);
for (const p of ['packages/graph-worker/src/query-service.ts','packages/search/src/index.ts','packages/query-engine/src/index.ts']) {
  assert(execFileSync('git',['show',`${base}:${p}`]).equals(readFileSync(p)), `Frozen query/search source changed: ${p}`);
}
proof.queryAndSearchFrozen = true;
const beforeHost = read(`${evidence}/host-query-before-snapshots/${host}`);
const originalWrapper = '    request: async (payload: unknown) => editorReplySchema.parse(await handle(payload)),';
const repairedWrapper = "    request: async (payload: unknown) => {\r\n      const value = await handle(payload);\r\n      return isQueryEnvelope(payload) && !payload.name.startsWith('workspace.') ? value as EditorReply : editorReplySchema.parse(value);\r\n    },";
assert(beforeHost.includes(originalWrapper) && beforeHost.replace(originalWrapper,repairedWrapper) === read(host), 'G03 repair exceeds admitted wrapper scope');
proof.g03Production = { exactlyAdmittedRequestWrapper:true, noNewProductionScope:true };
const unit = 'tests/unit/desktop-host.test.ts', steps = 'tests/bdd/steps/project-journal-runtime.steps.ts', feature = 'tests/bdd/features/project-journal-runtime.feature';
for (const p of [unit,steps]) assert(hash(p) === hash(`${evidence}/host-query-score-before-snapshots/${p}`), `Score1 immutable new fixture drift: ${p}`);
assert(hash(feature) === hash(`${evidence}/host-query-pre-review-snapshots/${feature}`), 'Previously admitted feature changed');
assert(read(unit).startsWith(read(`${evidence}/host-query-before-snapshots/${unit}`)), 'Prior host assertions modified');
assert(read(unit).slice(read(`${evidence}/host-query-before-snapshots/${unit}`).length).includes('score: 1'), 'New unit exact score1 absent');
assert(read(steps).slice(read(steps).indexOf("Given('a real editor host and a reused client with searchable content'")).includes('score: 1'), 'Appended PR07 exact score1 absent');
proof.fixtureCorrection = { currentScore1SourcesByteExact:true, onlyAllowedChanges:['new desktop-host final regression score: 1 -> score: 2','appended PR07 Then score: 1 -> score: 2'], preserveUUIDShapeOwnerRemoteRevisionAssertions:true, priorAssertionsSeedsCountsTimeoutsFixturesUnchanged:true };
const ui = read(`${change}/tdd/deferred-admission/project-journals.feature`); let examples=0,table=false,header=false;
for (const line of ui.split(/\r?\n/)) { if (/^\s*Scenario(?: Outline)?:/.test(line)) { table=false;if(!/Scenario Outline:/.test(line)) examples++; } if (/^\s*Examples:/.test(line)) {table=true;header=false;} if(table&&/^\s*\|/.test(line)) {if(header) examples++;else header=true;} }
assert(hash(`${change}/tdd/deferred-admission/project-journals.feature`) === hash('tests/bdd/features/project-journals.feature') && examples===71 && (ui.match(/^\s*Scenario(?: Outline)?:/gm)||[]).length===60, 'UI original drift');
proof.ui = { declarations:60, examples:71, byteExact:true, pendingPhase07:true };
const initial = JSON.parse(read(`${evidence}/pre-tdd-initial-fail.json`));
assert(initial.gateStatus==='FAIL' && Object.entries(initial.reviewedArtifacts).filter(([p])=>p.includes('/pre-implementation-review-snapshots/')).every(([p,h])=>hash(p)===h), 'Historical initial FAIL drift');
const control = read('docs/phase-control/CURRENT_PHASE.md');
for (const field of ['ACTIVE_CHANGE: add-project-journal-runtime','ACTIVE_PHASE: 06','PHASE_STATUS: PLANNING',`BASE_COMMIT: ${base}`,'NEXT_PHASE_ALLOWED: false','ARCHIVE_ALLOWED: false']) assert(control.includes(field), field);
assert(JSON.parse(read('upstream/baseline.json')).commit==='be800f171172c259d4dd942346e4d247a0783738','Upstream pin');
for (const n of ['phase-pre-pass.log','phase-pre-adapter-repair-pass.log','phase-pre-global-guards-pass.log','phase-pre-host-query-pass.log']) assert(read(`${evidence}/${n}`).includes('GATE_STATUS: PASS'), `Actual prior PRE missing: ${n}`);
const focused = read(`${evidence}/host-query-focused-green.log`);
assert(focused.includes('1 failed | 25 passed (26)') && focused.includes('-     "score": 1,') && focused.includes('+     "score": 2,'), 'Real scoring FAIL missing');
const probeArgs = ['--require','./scripts/windows-user-info-shim.cjs','--import','tsx',`${evidence}/host-query-baseline-probe.ts`];
const probe = spawnSync(process.execPath,probeArgs,{encoding:'utf8',timeout:30000});
assert(probe.status===0, `Independent baseline host probe failed: ${probe.stderr}`);
writeFileSync(`${snapshots}/independent-baseline-probe.log`, `$ node ${probeArgs.join(' ')}\n${probe.stdout}${probe.stderr}EXIT_CODE: ${probe.status}\n`);
const rows = probe.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line));
assert(rows.length===2 && rows[0].owned===true && rows[1].owned===false && rows.every(row=>row.revision===3 && row.result.length===1 && row.result[0].score===2 && row.result[0].uuid===row.block) && rows[0].block===rows[1].block,'Independent unchanged real owner/remote score2 contract');
proof.independentProbe = { ownerAndRemote:true, canonicalUUID:true, exactScore:2, unchangedRevision:3, qualification:'byte-exact frozen host API executing current portable owner; query-service/search/query-engine unchanged; not whole frozen worker or native upstream execution' };
const sourcePaths = [...control.split('IMPLEMENTATION_SCOPE:')[1].split('PROCESS_CONTROL_SCOPE:')[0].matchAll(/^- (.+)$/gm)].map(m=>m[1].trim()).filter(existsSync);
sourcePaths.push('AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md','docs/phase-control/CURRENT_PHASE.md','docs/ARCHITECTURE.md','docs/source-map.md','docs/VERIFICATION-LEDGER.md','upstream/baseline.json','package.json','packages/graph-worker/src/query-service.ts','packages/search/src/index.ts','packages/query-engine/src/index.ts');
for (const n of ['proposal.md','design.md','tasks.md','handoff-contract.md','specs/project-journal-runtime/spec.md']) sourcePaths.push(`${change}/${n}`);
for (const n of ['query-engine','search','desktop-cli-runtime','render-subscriptions']) sourcePaths.push(`openspec/specs/${n}/spec.md`);
for (const n of ['pre-before-host-query-fixture.json','pre-before-host-query-fixture.md','phase-pre-host-query-pass.log','host-query-score-repair-plan.md','host-query-repair-plan.md','runtime-guard-repair-plan.md','host-query-baseline-probe.ts','host-query-baseline-probe.log','host-query-frozen-baseline-host.ts','host-query-focused-green.log']) sourcePaths.push(`${evidence}/${n}`);
for(const p of new Set(sourcePaths)) {const target=`${snapshots}/${p}`;mkdirSync(dirname(target),{recursive:true});copyFileSync(p,target);artifacts[target]=hash(target);}
for(const p of [unit,steps]) artifacts[`${evidence}/host-query-score-before-snapshots/${p}`]=hash(`${evidence}/host-query-score-before-snapshots/${p}`);
writeFileSync(`${snapshots}/preservation.json`,JSON.stringify(proof,null,2)+'\n');
for(const n of ['review-verification.mjs','independent-baseline-probe.log','preservation.json']) artifacts[`${snapshots}/${n}`]=hash(`${snapshots}/${n}`);
const review = `# Fresh scoped host-query fixture PRE — PASS\n\nReviewer: GPT-6 (Codex, fresh read-only frontier model family), session /root/runtime_host_query_fixture_pre; precise serving identifier unavailable. Reviewed 2026-10-15. Only primary PRE evidence and this review's immutable snapshots/logs were written.\n\nThis PRE continues the full previously admitted phase06 runtime scope and its broad/adapter/G01/G02/G03 PRE and actual machine PRE history. All468 previous host PRE fingerprints match. Frozen base/HEAD ff007f57ceb98d8781077014dafb220474541412 and upstream pin remain unchanged. Active runtime is PLANNING with archive/next false. No POST, completion, archive or phase07 approval is granted.\n\nG04 is a construction error in two newly appended fixtures. Independent gitshow byte comparison proves the frozen host source exact; current query-service, search and query-engine match the frozen commit. Independent real execution of that host API on the current portable worker returns one canonical block UUID with exact score2 in owner and canonical remote reuse paths; revision stays3. This is retained Tessera host-contract evidence, qualified as current portable owner execution, not native upstream or a whole frozen worker. Actual focused25PASS/1FAIL remains preserved with expected1/received2. The search text projection includes string-valued attributes and counts keyword occurrences; exact score2 is the observed unchanged existing contract.\n\nPermit only score1 to exact score2 in the last new desktop-host regression and the appended PR07 host BDD Then. Every UUID, result shape, owner/remote path, no-revision assertion and cleanup remains. No prior expectation, count, seed, timeout, tolerance, fixture, search engine, production scope, baseline or gate changes are admitted. This corrects an independently established new-fixture construction error, not an assertion alteration solely for green. Root must run actual fresh machine PRE before either correction or further acceptance.\n\nG03 production is exactly the previously admitted generic non-workspace query passthrough wrapper after validated handle; editor and strict workspace validation, envelopes/auth/locks and worker authority remain. G01 global stored title rejection and G02 complete project-parent membership/cycle rejection remain within their previous admission, with Datalog source selection and canonical fallback retained. No expanded guard repair is admitted.\n\nAll302 closed artifacts are preserved:301 byte-exact plus exactly one approved domain-index export. All17 original source snapshots are intact, historical initial FAIL fingerprints remain, and all60/71 original UI outcomes are byte-exact and pending phase07. Both current score1 fixtures are byte-exact against immutable before snapshots. Full prior runtime/readiness admission and eight readiness exceptions remain; no normative requirement is relaxed.\n\nAfter the permitted correction, required retained focused contracts, own runtime BDD with zero undefined, native full parity, serial verify, real browser/desktop checks, strict/boundary/audit, own OpenSpec Verify and fresh POST/actual machine POST are still required before sync/archive. Previous green runs qualify their preserved source state only. This bounded PRE does not rerun or approve the final matrix. Reviewed current production/control/tasks/plans/docs and mutable tests are immutable copies; report dependencies contain no primary POST or primary review cycles.\n`;
writeFileSync(`${snapshots}/review.md`,review);artifacts[`${snapshots}/review.md`]=hash(`${snapshots}/review.md`);
const report = { gateStatus:'PASS', reviewerContext:'fresh-read-only', reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable)', implementationModel:'GPT-6 (Codex, frontier model family)',changeName:'add-project-journal-runtime',phase:'06',reviewSession:'/root/runtime_host_query_fixture_pre',preconditions:[
  'Fresh distinct read-only review with honest model identity; only primary PRE evidence and own immutable snapshots/logs written.',
  'Full runtime broad/adapter/G01/G02/G03 admission and actual machine PRE remain continued; all468 preserved prior fingerprints exact. Frozen HEAD/base and upstream pin retained; active06 PLANNING with next/archive false.',
  'G03 implementation independently byte-proved exactly the admitted request-wrapper correction; no new production scope, engine, envelope/auth/lock/workspace validation change.',
  'G04 new score1 fixture construction error independently proven by byte-exact frozen gitshow host, frozen unchanged query/search/engine sources, and real baseline-host/current-portable-owner execution for owner and canonical remote reuse: exact canonical UUID score2, unchangedR3. Evidence is not native upstream or whole frozen-worker execution.',
  'Only two exact1-to2 expectation changes admitted: final new desktop-host regression and appended PR07 Then. UUID/result shape/owner/remote/no-revision assertions retained; no old assertion/count/seed/timeout/tolerance/fixture/baseline/gate alteration.',
  'Actual focused scoringFAIL25PASS1FAIL preserved; both current score1 fixture sources byte-exact immutable before snapshots. Fresh actual machine PRE must precede correction or acceptance.',
  'All302 closed prerequisite artifacts preserved301 byte-exact plus exact one domain-index export, all17 original source snapshots intact, initial FAIL evidence immutable; original60/71 UI outcomes byte-exact and pending07. Full prior runtime/readiness admission continued.',
  'After correction retain required focused/BDD/native parity/serialverify/browser/desktop/strict/boundaries/audit/ownVerify then freshPOST/actualPOST before sync/archive. No POST, archive, UI approval or completion claim; snapshot dependencies avoid mutable control/tasks/primaryPOST cycles.'
],reviewedArtifacts:artifacts};
assert(Object.entries(artifacts).every(([p,h])=>readFileSync(p).length>0 && hash(p)===h),'Final nonempty immutable fingerprints');
writeFileSync(`${evidence}/pre-implementation-review.md`,review);
writeFileSync(`${evidence}/pre-implementation-gate.json`,JSON.stringify(report,null,2)+'\n');
assert(Object.entries(artifacts).every(([p,h])=>hash(p)===h),'Final fingerprints after primary replacement');
console.log(JSON.stringify({gateStatus:'PASS',artifactCount:Object.keys(artifacts).length,primarySHA256:hash(`${evidence}/pre-implementation-gate.json`),reviewSHA256:hash(`${evidence}/pre-implementation-review.md`),proof},null,2));
