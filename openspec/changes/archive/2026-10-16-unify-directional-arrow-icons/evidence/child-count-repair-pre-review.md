# Fresh bounded child-count repair PRE review — PASS

Change: unify-directional-arrow-icons. Phase: 07. Session: child-count-repair-pre-fresh-read-only-2026-10-16-root-arrow_child_pre.
Reviewer: GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable). This distinct context changed no production, tests, plans, control, canonical specs, gate code or historical evidence. Only this report, its JSON, the identical primary PRE and the new child-count-repair-pre-snapshots namespace are written.

## Decision and bounded scope

The initial finding is valid: main.tsx:1235 conditionally renders button.child-count with visible count plus ↳ and the existing toggle(block.uuid) handler. This separate disclosure affordance is covered by the operator-selected all-navigation/disclosure requirement. The native select/summary exclusion does not apply. The accepted repair contract supplies sufficient planning detail without narrowing the requirement. The supplemental remaining-button-glyphs-before-repair.json inventory identifies this glyph and Undo/Redo; the latter are editing actions outside the selected scope.

PRE PASS permits only replacing the child-count button's visible glyph with the existing DirectionalArrowIcon facing right, retaining the numeric count and setting aria-label to its exact old accessible name (`count ↳`). Keep conditional visibility, onClick/toggle, focusability and state unchanged. No new component, CSS, graph/editor command, protocol or other production edit is authorized. Four other production files and three other tests remain frozen.

The sole test repair is an additional collapse → child-count disclosure → reveal cycle in the existing block-disclosure browser case, retaining every previous assertion. Before production, its geometry/right-direction assertion must fail because no SVG exists. After repair, prove visible text is the count alone, the old accessible name is exact, activating the button reveals the same child UUID, and the exact authoritative snapshot including revision/documents equals the pre-action snapshot. Existing BDD already covers the disclosure and runs this browser suite. Actual machine PRE must PASS before related production, and this genuine missing-SVG RED must precede production.

## Independent checks and evidence

All 31 original PRE fingerprints match. Its preserved bytes hash to 0a13b265f11f8b07a67e96cca329c43051777cb3703e70bb4659b85b7e17988b. Initial POST remains FAIL, byte-exact SHA-256 f960ed3c8f121215bba4b30d091026d9073e40ee64326ed2df59fc2f3cb4835d; all 57 fingerprints and 19 historical post-snapshots match. Current primary POST remains that FAIL. Current primary PRE before replacement remains the original and is retained both in the new snapshot namespace and pre-before-child-count-repair.json.

All 8024 dependencies and seven repair-preservation hashes match with zero missing/changed files. All five current production sources match final-ui-sources.json; all five original source hashes match the original PRE snapshots. The browser test matches the initial failed POST snapshot exactly. No production/test repair has occurred. Baseline stays d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51; upstream pin stays be800f171172c259d4dd942346e4d247a0783738.

Reviewed AGENTS, roadmap, quality/model policies, current control/plans/tasks/delta, canonical editor-ui and project-journals requirements, repair contract, main/icon sources, browser/BDD checks and original evidence. Control is PLANNING, PRE/POST REQUIRED, archive and next phase false. Original scope remains five UI files/four tests, further bounded here to main.tsx and the existing browser test. Renderer-local disclosure and worker authority remain intact. No architecture decision, compatibility change, graph-mode ambiguity or escalation conflict arises.

Reviewer executed pnpm check:phase-gate: EXIT 0, GATE_STATUS PASS (safe audit only), preserving inherited process-local Git safe.directory configuration. Reviewer executed pnpm exec openspec validate unify-directional-arrow-icons --strict: EXIT 0, valid. No implementation or acceptance tests were executed by this PRE reviewer. Evidence generation encountered an unsupported Python write_text newline argument after creating snapshots; retry used byte writes, with no source/test/planning changes or evidence overwrites.

## Remaining gates

The r2 acceptance and implementer OpenSpec Verify remain historical, not repair acceptance. Preserve initial FAIL/review/snapshots and all prior failures. After actual PRE and genuine RED, rerun focused browser 4, regressions 51, BDD 5 scenarios/15 steps, verify 615 tests/141 files, pinned parity 41 tests/21 files, rebuilt desktop and 3 real desktop tests, and strict 31-item validation with existing qualifications. Use distinct r3 logs/inventory/source manifest/own verification and new repair POST snapshots. The operator SVG is product policy; no upstream visual parity is claimed.

This PASS covers bounded repair planning only. Actual PRE, repair acceptance, fresh POST, actual POST, exact sync and archive remain pending. ArchiveAllowed=false and NextPhaseAllowed=false. All 19 mutable reviewed artifacts are snapshotted anew, including current control/tasks/plans, sources/tests, own verification and primary PRE/POST. Hashes point to those snapshots and immutable prior evidence/policies/manifests/contracts, without self-reference. No lifecycle transition was performed.
