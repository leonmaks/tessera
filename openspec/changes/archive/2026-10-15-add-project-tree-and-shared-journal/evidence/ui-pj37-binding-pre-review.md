# PJ37 step binding supplemental PRE review

Verdict: PASS for the bounded PJ37 Then/And assertion split only. This supplemental harness review does not replace the primary phase PRE, run a gate, accept product behavior, permit archive, or enable the next phase.

Reviewer: GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable). Review session: `/root/ui_pj37_step_review`. Only these new review artifacts and their independent snapshots were written. No production, tests, controls, prior reports or gates were edited; no agent was delegated and no tests or gates were executed.

Active change: `add-project-tree-and-shared-journal`, phase 07, IMPLEMENTATION; base `ff007f57ceb98d8781077014dafb220474541412`; upstream pin `be800f171172c259d4dd942346e4d247a0783738`. The recorded earlier actual machine PRE log ends `GATE_STATUS: PASS`. This review grants no broader scope.

## Findings

No blocking finding in the binding delta. Direct source comparison confirms all text outside the original PJ37 assertion branch is byte-identical. The new-route assertion prefix is byte-identical. The complete moved legacy suffix preserves its assertion tokens, expected values and operations; only a space before `const day` differs, so the repair note's phrase "byte-identical" is literally true of the assertions but not of the entire suffix's whitespace.

The first Then now checks the requested URL after the unchanged When directly opens and reloads it; checks absence of the not-found state; and checks the UUID-addressed project overview, project journal plus event row, or event card plus exact body text as appropriate. The literal legacy And now visits the ordinary page and asserts its exact body text, opens the day via the existing semantic command, visits its day address, and asserts the returned day UUID/date in the authoritative snapshot. Every prior assertion remains and executes in its specified step. The existing day check is a graph snapshot assertion following actual navigation; this review preserves that check and does not claim stronger UI coverage than it provides.

The phrase dispatcher passes the immutable phrase into `then`; the exact legacy phrase selects its dedicated branch. Both Then and And have concrete checks. No assertion is omitted, weakened, swallowed or replaced by an empty/default success branch. The immutable feature retains all eight examples: four explicit address forms in each of web and desktop. Desktop still switches to the real Electron driver; both shells still reload in When.

The preserved failed aggregate independently contains eight PJ37 failures, all at the legacy And, each expecting the original new-route URL while the actual URL is `/journal/2031-03-19` (four HTTP and four `tessera://app`). Its original first Then necessarily completed before each And failure. The old branch ran legacy navigation in that first Then, then its repeated invocation immediately rechecked the original URL. The split repairs that erroneous repeated action rather than altering expected behavior.

## Integrity and required follow-up

The live, original-source, umbrella and frozen-plan feature files are byte-identical (SHA-256 `4ce44ae6ade1af0099edfe7790fb6a46a2cdbaad41193731edf6e1fb116b1fa9`). The earlier fixture PRE JSON and Markdown remain unchanged; all 25 artifacts fingerprinted by that earlier JSON independently validate and are non-empty. Their immutable original verdict is not revised by this report.

The historical aggregate remains FAIL: 87 scenarios, 78 passed, 9 failed; 504 steps, 493 passed, 2 skipped, 9 failed. PJ48 is the separate ninth failure and is outside this review. Run all eight unchanged PJ37 web/desktop examples and the complete unchanged UI aggregate, then required verification/parity; any required failure continues to block phase progression. No timeouts, fixtures, feature examples, assertions, baselines, previous-phase sources or public contracts may be weakened to obtain PASS.

The JSON fingerprints independent non-empty snapshots of all listed reviewed inputs and this report. Root must confirm the reviewed current steps/features still match their source hashes before execution. Snapshot integrity is preserved even if a later authorized source edit requires a fresh review.