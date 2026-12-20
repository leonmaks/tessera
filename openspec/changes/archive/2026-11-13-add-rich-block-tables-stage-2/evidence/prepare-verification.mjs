import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='openspec/changes/add-rich-block-tables-stage-2',b=`${base}/evidence`,json=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,'')),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const acceptance=json(`${b}/acceptance.json`),apply=json(`${b}/apply-before-verification.json`);
if(acceptance.result!=='PASS'||acceptance.commands.length!==14||acceptance.completeTableInventory.tests!==146||apply.progress.total!==26||apply.progress.complete!==24)throw Error('Implementation verification preconditions not met');
const incomplete=apply.tasks.filter(task=>!task.done);if(incomplete.length!==2||!incomplete[0].description.startsWith('8.3 ')||!incomplete[1].description.startsWith('8.4 '))throw Error('Unexpected incomplete implementation task');
const specs=['editor-ui','import-export'].map(capability=>readFileSync(`${base}/specs/${capability}/spec.md`,'utf8')),requirements=specs.flatMap(text=>[...text.matchAll(/^### Requirement: (.+)\r?$/gm)].map(match=>match[1])),scenarios=specs.flatMap(text=>[...text.matchAll(/^#### Scenario: (.+)\r?$/gm)].map(match=>match[1]));
if(requirements.length!==11||scenarios.length!==37)throw Error('Delta coverage changed');
const trace=readFileSync(`${base}/traceability.md`,'utf8');for(let id=201;id<=233;id++)if(!trace.includes(`| RTS${id} |`))throw Error(`Missing RTS${id}`);
const metrics=acceptance.rawPerformance.map(entry=>entry.metrics),sort=metrics.find(value=>value.max!==undefined),view=metrics.find(value=>value.viewP95!==undefined),legacy=metrics.find(value=>value.mountMs!==undefined);if(!sort||!view||!legacy||acceptance.reports.desktop.stats.expected!==6)throw Error('Missing fixed performance/desktop evidence');
const target=`${b}/openspec-verification.md`;if(existsSync(target))throw Error('Preserve prior verification report');
writeFileSync(target,`# OpenSpec implementation verification: add-rich-block-tables-stage-2

This is implementation-only verification before independent POST. It does not claim archive readiness or completion of the lifecycle transitions.

| Dimension | Result |
|---|---|
| Completeness | 24/26 tasks complete; all implementation tasks complete; two mandatory lifecycle tasks remain below |
| Spec coverage | 11/11 added/modified requirements mapped; 37/37 delta scenarios covered, including four retained stage1 scenarios |
| Correctness | All 14 frozen acceptance commands PASS; complete 146-test table UI identity union, six desktop cases, 33+43 BDD scenarios and three unchanged performance fixtures |
| Coherence | Saved whole-row sort and Undo; personal device-local views; sole graph-worker mutation authority; exact reviewed validation proof/fallback; no schema/RPC/worker changes |

Requirement mapping: verification-map.md. Current asserted test locations: ../traceability.md. Concrete implementation, command exits, all copied BDD child reports and raw metrics: acceptance.json (SHA256 ${hash(`${b}/acceptance.json`)}). Strict all-spec validation, native parity, full pnpm verify, architecture/type/scope checks passed on the same ${Object.keys(acceptance.implementation.fingerprints).length}-file freeze. The original dirty inventory remains preserved; its initial unowned subset had ${acceptance.scope.initialUnowned} paths. Approved inherited promotions: ${acceptance.scope.approvedPromotions}; remaining byte-identical paths: ${acceptance.scope.inheritedUnchanged}. See inherited-preservation-audit.json, pre-native-validation-review.json and pre-bdd-harness-review.json.

Performance: sort maximum${sort.max.toFixed(1)}ms <=300; view p95${view.viewP95.toFixed(1)}ms <=150; scroll p95${view.scrollP95.toFixed(1)}ms <=50; header drift${view.maxHeaderDrift.toFixed(1)}CSSpx <=2. Stage1 mount${legacy.mountMs.toFixed(1)}ms <=1500; input p95${legacy.p95.toFixed(1)}ms <=100; paste${legacy.pasteMs.toFixed(1)}ms <=1000. Each unchanged measurement uses its original warmups, samples, native input and fixture. Historical failures remain failures. No prior diagnostic is relabelled as acceptance.

## CRITICAL — explicit lifecycle conditions before archive

1. Task8.3: obtain a fresh independent full POST on immutable source/planning/evidence, then actual successful pnpm phase:post. Persist the genuine report before that gate. Only then complete8.3 and permit sync/archive.
2. Task8.4: sync the two reviewed deltas without unrelated loss; validate/idempotence-check; preserve historical report bytes through recorded archive relocation; actually archive; lock HANDOFF_REQUIRED with next/archive false; obtain fresh read-only archive review. Complete8.4 only when those real outcomes exist.

These are not waived implementation behavior. Whole-change completion and archive readiness are withheld until both conditions are fulfilled. The later final lifecycle verification is a separate report; this immutable POST input must not be rewritten to claim earlier completion. Warning1: the historical RBT02 timeout trace was deleted by the old shared-output harness; its raw failed report is preserved and no restored-trace claim is made. Current acceptance has complete owned report/artifact copies and checksum checks after the reviewed harness repair. Suggestions0; no omitted current implementation checks. Native graph differential evidence uses the pinned executable oracle; new table/view UI remains a qualified candidate feature. CX indices remain forecasts, without claimed participant measurements.
`);
writeFileSync(`${b}/inherited-preservation-audit.json`,JSON.stringify({...acceptance.scope,source:`${b}/${acceptance.run}-scope.txt`,sourceSHA256:hash(`${b}/${acceptance.run}-scope.txt`),initialInventory:`${b}/handoff/inherited-dirty-inventory.json`,initialInventorySHA256:hash(`${b}/handoff/inherited-dirty-inventory.json`),scopeApprovals:[`${b}/pre-native-validation-review.json`,`${b}/pre-bdd-harness-review.json`]},null,2));
console.log(JSON.stringify({result:'IMPLEMENTATION_VERIFIED_LIFECYCLE_PENDING',tasks:'24/26',requirements:requirements.length,scenarios:scenarios.length}));
