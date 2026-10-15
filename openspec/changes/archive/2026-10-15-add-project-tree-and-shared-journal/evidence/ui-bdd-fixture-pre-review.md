# Focused UI BDD fixture PRE review

Verdict: PASS for the three bounded harness repairs only. This is supplemental fixture review, not the primary phase PRE, a machine transition, behavioral acceptance, POST, or archive authorization.

Reviewer: GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable). Session: `/root/ui_bdd_fixture_review`. The reviewer read production/test artifacts without editing them and wrote only this new report, its JSON record and its own immutable review snapshots. No delegated reviewer or actual gate was invoked.

Active change is `add-project-tree-and-shared-journal`, phase 07, IMPLEMENTATION, frozen base `ff007f57ceb98d8781077014dafb220474541412`. Existing primary PRE SHA-256 is `68e92f1bb8d8abf39d3c82f8c79fc1ac13465057ba8e5473efe3b3f33323f93a`; the existing `ui-return-machine-pre.log` records actual PRE PASS. Neither artifact is replaced by this review. Next phase and archive remain disabled.

## Findings

No blocking finding in the reviewed delta. A direct comparison of `ui-bdd-bindings-before-fixes.ts` with current `project-journals.steps.ts` shows only the following changes:

- The Cucumber adapter now declares actual JavaScript arity 0, 1 or 2 matching the immutable phrase's capture count. It passes the same captured strings and world into the same concrete Given/When/Then implementations, preserves the 60000ms timeout, and rejects unsupported arity. The original aggregate log contains exactly 15 explicit Cucumber function-arity failures. Correcting invocation makes previously unexecuted behaviors testable; it does not assert their success.
- PJ58 Given now awaits visibility of its actual seeded event row before the malformed projection interceptor is installed in When. `ProjectJournalDriver.go` previously awaited only `.topbar`, which does not establish a committed journal context. The added wait establishes the spec's displayed-valid-context precondition. The corrupt version/UUID/scope payload, recoverable alert check, last-good row/content checks and complete unchanged snapshot assertion remain intact.
- PJ53 Given now closes and reopens the owner on the same persisted graph after seeding the existing user page, then captures the original whole-snapshot baseline. The tested When still performs a separate worker restart and opens Projects. The original failure differs only in transient `canUndo: true` versus `false`. Current and already-frozen architecture explicitly describe host-session history and exclude persistent undo; `createEditorRuntime` creates a new portable runtime/outliner, whose history stacks start empty. PJ53 specifies persisted identity, user facts and no extra identity transaction, not persistence of session history. Preparing an already-existing persisted page aligns Given with that contract while retaining exact identity, UUID, fact, revision and history-flag assertions across the tested restart.

The whole region from `unchanged` through the last Then implementation is byte-for-byte unchanged relative to the preserved pre-fix source. The live, original-source, umbrella BDD and frozen-plan feature copies all share SHA-256 `4ce44ae6ade1af0099edfe7790fb6a46a2cdbaad41193731edf6e1fb116b1fa9`. No feature, expected value, seed, timeout, production/runtime source, primary review, control record or public/history contract change is authorized by this verdict.

## Evidence and limits

Read: AGENTS, roadmap, phase/model policy, current control, pinned upstream baseline, active project-journals delta (including PJ53/PJ58), canonical runtime contract, architecture, original/current step source, immutable feature copies, driver/runtime/history implementation, primary PRE and recorded actual PRE log. The JSON record fingerprints non-empty independent snapshots of these artifacts and records their reviewed source paths.

The first full run remains FAIL: 87 scenarios, 68 passed, 19 failed; 504 steps, 442 passed, 43 skipped, 19 failed. This review did not rerun Cucumber or parity and does not relabel the historical run. PJ39/PJ48 behavior remains outside this fixture verdict and must be diagnosed and repaired within separately admitted UI production scope. After fixture repair, execute the complete unchanged aggregate and all required phase verification/parity checks; any remaining required failure blocks phase progression. Previous-phase code remains read-only.
