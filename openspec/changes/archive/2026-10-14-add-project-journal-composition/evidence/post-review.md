# Fresh independent POST review — FAIL

Reviewer: GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable), session `/root/composition_post`, 2026-10-14. Only reviewer reports were written. Source, tests, planning, control, baseline and prior evidence were not edited. The OpenSpec verify skill informed completeness/correctness/coherence checks for `add-project-journal-composition`.

## Blocking finding: overlapping prepared commits bypass stale rejection

`packages/outliner/src/index.ts:153–158` protects repeat calls on one candidate, but separately prepared candidates do not share a serialization boundary. Both can read the same authority snapshot and pass the fact/history check before either history entry is registered. `commitAssertions` computes exact retractions/additions from each original base at lines 244–250; the second transaction therefore does not retract facts just written by the first. History registration at line 257 also occurs after asynchronous persistence/listener completion.

I independently reproduced this three times using the actual SQLite `:memory:` graph and public outliner facade, with no mock or source changes:

```ts
const page = await outliner.createPage("P");
const block = await outliner.insertBlock({ content: "Base", position: { kind: "last-child", parent: page.uuid } });
const make = (content: string) => outliner.prepareComposition({
  operationId: nextUUID(),
  steps: [{ kind: "block.update", uuid: block.uuid, content }], effects: []
});
const a = await make("A"), c = await make("C");
await Promise.allSettled([a.commit(), c.commit()]);
await outliner.undo();
```

Both candidate promises fulfilled; two reports committed at revisions 3 and 4. Direct pull then exposed `:outliner/content: ["A", "C"]` and two `:block/content/document` values. The visible snapshot selected `"A"`. Immediate undo rejected `HISTORY_CONFLICT: owned facts changed outside this history`, preserving the already corrupted facts. Thus CO05 stale refusal, singular semantic structural state, and ordered shared history are not satisfied under an overlap permitted by the exposed facade. The design mentions the worker queue, but this capability has no caller precondition forbidding overlapping candidate commits, and explicitly allows multiple preparations to coexist. A future runtime queue cannot certify this current standalone prerequisite.

Required repair: add permanent concurrent-candidate regression coverage before the production repair; serialize the authoritative recheck, transaction and history movement through one outliner mutation lane, including interactions with ordinary commands and undo/redo. The second candidate must recheck after the first completed operation and reject stale without a second transaction. Do not replace exact inverse assertions with whole-cell replacement to conceal the race, weaken CO05, or discard history conflicts. Repair remains within the original outliner production scope, and requires fresh verification and POST before archive.

## Bookkeeping amendment — independently accepted

The frozen original tasks mixed POST/archive execution into checkboxes that OpenSpec verification itself checks before POST/archive. Live/final-plan tasks now track implementation/readiness while preserving OpenSpec Verify → independent POST → actual machine POST → sync/archive → final audit as mandatory lifecycle guards. This is an accounting correction, not a behavior, assertion, scope, seed, exit criterion or archive waiver. The independent PRE amendment is recorded separately in `pre-bookkeeping-amendment.json`; the original PRE report remains unchanged. This acceptance does not override the blocking correctness finding or confirm the currently checked implementation tasks as functionally complete.

## Verification and evidence

| Dimension | Independent assessment |
|---|---|
| Completeness | OpenSpec reports 8/8 tracked tasks, four requirements and CO01–CO10 bindings. Existing tests pass, but the reproduced CO05/shared-history gap prevents complete acceptance. |
| Correctness | Existing sequential contracts, exact ownership, retained-cell namespace/disjointness, UUID replay and native structural projections were inspected. Overlapping commits fail the required stale/history behavior. |
| Coherence | Production remains confined to outliner index.ts; runtime validation, semantic structural reuse and interface effects preserve dependency direction. Shared mutation ordering is incomplete. |

The independent `pnpm verify` rerun with installed Git `usr/bin` prepended, `VITEST_MAX_WORKERS=4`, and approved escalation passed all 512 tests across 121 files, including native composition parity. Boundaries, specs, safe machine audit and typecheck passed. Strict all-item OpenSpec validation passed 30/30. Existing focused37, properties4 (seed20261014, 50 runs), BDD20/88, native-plus-qualified4 and fullparity38 logs were inspected and their claims match. Existing sequential suites do not cover the newly reproduced overlap.

The initial independent default-sandbox full verification failed 7 tests: six native probes could not open pnpm store-operation locks, and the real worker test encountered sandbox `uv_os_get_passwd` ENOMEM. These are preserved as an explicitly failed attempt in the JSON report, not relabelled PASS. The escalated rerun used the same assertions/seeds/timeouts. The implementer original fullverify FAIL4 also remains intact and qualified separately from its successful environment repair.

Preservation checks: all190 predecessor hashes, all51 original PRE fingerprints, all3 runtime admission source hashes and all7 current/pre-contract equalities matched. HEAD remains frozen `ff007f57ceb98d8781077014dafb220474541412`; upstream remains `be800f171172c259d4dd942346e4d247a0783738`. Original umbrella PRE FAIL and runtime RED remain pending, not GREEN. Native oracle execution compares UUID/text/tree/page/relative order and move/edit report counts; product metadata/history policies remain qualified extensions, and old test-double fixtures remain labelled compatible:false.

OpenSpec Verify: FAIL due to the blocking correctness finding. Safe machine audit: PASS, not machine POST. POST: FAIL. Archive allowed: false. Next phase allowed: false. Whole shared-journal feature remains incomplete. No archive or next-phase work was performed.

Control review used the current VERIFICATION state and exact scope/model/baseline fields; the report fingerprints the immutable pre-source control and records current reviewed control fields in JSON, excluding mutable lifecycle fields from live-file fingerprints so subsequent lifecycle changes cannot rewrite historical evidence.
