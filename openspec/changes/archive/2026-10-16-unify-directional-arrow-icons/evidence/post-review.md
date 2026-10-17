# Fresh independent POST review — FAIL

Change: unify-directional-arrow-icons. Phase: 07. Session: arrow-post-fresh-read-only-2026-10-16-root-arrow_post.
Reviewer: GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable). This distinct reviewer context made no production, test, planning, control, canonical-spec or old-evidence edits. Only this review, its JSON report and immutable review snapshots were written.

## Blocking finding

[P2] A collapsed-child disclosure still renders the old arrow. apps/web/src/main.tsx:1235 renders `{children(block.uuid).length} ↳` inside button.child-count, whose onClick calls toggle(block.uuid). It appears when a block is collapsed and has descendants. It is therefore an application disclosure button within the operator-selected navigation/disclosure scope, but its arrow remains a text glyph rather than the supplied filled SVG. The native select/summary exclusion does not apply. The implementer explicitly accepted the finding and confirmed there is no operator exclusion. The 13-call inventory and current browser fixture omit this affordance; checking the neighboring gutter fold does not establish coverage of the separate count button.

Required repair: include that existing disclosure affordance using the shared component, keep the child count and existing action/geometry/accessibility behavior, and add a permanent exact-geometry and unchanged-graph regression in the existing authorized test scope. Follow bounded OpenSpec repair and fresh PRE/actual PRE before production repair; retain this FAIL, rerun affected acceptance and obtain a fresh POST. No source or test was changed by this reviewer.

## Reviewed candidate and independent checks

The five production files match final-ui-sources.json exactly. Their differences from the frozen PRE sources contain icon imports/implementations/call-site substitutions only: existing event handlers, semantic calls, local state discriminators, ARIA labels and disabled conditions remain intact. The four new tests contain exact path/orientation assertions, SVG node-identity probes, keyboard disclosure checks and exact graph snapshot equality. The broad selected scope nevertheless fails completeness because of the finding above.

All 8024 preserved dependency hashes match independently, with zero missing or changed files. All 31 PRE artifact hashes match; all five final source hashes match. Canonical editor-ui remains unchanged before authorized sync. The retained two feed scenarios preserve their behavior, and the approved delta changes icon presentation while adding two shared-arrow scenarios. No graph/domain/worker/persistence/protocol authority or architecture-decision change was found. The baseline remains be800f171172c259d4dd942346e4d247a0783738.

Reviewer executed pnpm check:phase-gate: EXIT 0, GATE_STATUS PASS (safe audit only). Reviewer executed pnpm test tests/unit/directional-arrow-icons.test.tsx tests/unit/block-content-view.test.tsx: EXIT 0, 8 tests / 2 files PASS. No browser/native/full acceptance was rerun by this read-only reviewer; the preserved implementer logs below were inspected.

## Historical acceptance and qualifications

The reviewed candidate's r2 logs report focused browser 4/4 PASS; browser regressions 51/51 PASS with retries=0; BDD 5 scenarios/15 steps PASS (four SSR examples plus a fresh subprocess running the four current UI tests); verify 615 tests/141 files PASS with boundaries/specs/safe-audit/typecheck; pinned parity 41 tests/21 files PASS; current desktop build PASS and three real Electron tests PASS with retries=0; strict OpenSpec validation 31 items/0 failures. Actual machine PRE log reports PASS. These remain historical command successes; they do not override the missing arrow or authorize archive. No upstream visual-parity claim is made for the explicit operator SVG choice; prior test-double qualifications remain binding.

The initial unit RED has four absent-component failures and one old-field glyph assertion failure. The early missing-export/helper narrowing typecheck and initial max-toolbar fixture failures remain separately retained and are not accepted as geometry RED. max-arrow-genuine-red.log demonstrates the original read-max button has zero SVG nodes. max-fixture-root-cause.md records the correction from the wrong new Ctrl+Space fixture to the existing Ctrl+Shift+P contract, and replacement of inconsistent cached fixture text by existing documentToPlainText(parseRichDocument(document)) derivation. Current graph/document assertions remain exact; old tests, expectations, timers, seeds, fixtures, baselines and gate code remain preserved. Earlier failed logs were neither relabeled nor overwritten by this review.

Demo-result.json records the existing semantic API result, a project plus meeting/task/note and verified shared UUIDs. This operational demo is distinct from production tests and introduces no new production helper. Preview launch is not acceptance evidence.

## Decision and postconditions

POST FAIL. Independent OpenSpec correctness/completeness verification is FAIL despite the implementer's historical PASS claim. ArchiveAllowed=false and NextPhaseAllowed=false. Actual machine POST, canonical sync and archive must not proceed. Freeze this candidate and report; preserve post-snapshots without overwriting them during repair. All mutable reviewed sources, tests, plans, tasks, control, canonical editor-ui, implementer OpenSpec Verify and primary PRE are copied into post-snapshots. The JSON fingerprints snapshots for those paths and immutable past logs/manifests directly, with no self-reference. A fresh repair review must use a new snapshot namespace.