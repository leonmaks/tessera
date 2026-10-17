# TDD chronology

Fresh independent PRE and machine PRE passed before any production/test edits (pre-review.md, pre-implementation-gate.json and reviewer execution evidence).

1. Added BDD and pure state/storage assertions. unit-red.log: two required behaviors missing, four previous tests pass. Added real browser regression: browser-red.log fails because the resize edge disappears in editing. Only then production changes began.
2. Unified read/edit frame and graph-scoped local presentation preferences. Initial source-edit helper failed an anchor check without writing main.tsx; the next helper identified the closing function boundary incorrectly. Restored the unchanged file tail from the frozen dirty baseline, without replacing prior work. typecheck-first/second/third retain actual diagnostics; third passes. No compiler configuration changes.
3. New tests pass (browser-first.log, three cases); adapted obsolete journal right-button/fullscreen tests to explicit operator replacement, retaining original tests under baseline. First complete journal browser run passes eleven cases (browser-all-first.log).
4. Storage malformed-shape fixture catches an array accepted through String coercion (storage-shape-red.log). Require a string before enum validation; unit-final.log passes eleven tests.
5. Added active-control keyboard regression. Plain list fixture passes (keyboard-red.log is a historical filename, NOT a claimed failure). Adding an existing supported centered paragraph exposes a real mutation: keyboard-alignment-red.log shows revision3->4 and lost alignment. Cause: parent's key capture marked Space/Enter on presentation controls as document input. Restrict journal content-intention capture to targets inside the editable DOM. keyboard-green.log passes with exact snapshot equality; fixture retained permanently.
6. Visual inspection found stale triangle placement after a font change under fixed viewport height. font-red.log reproduces the missing one-line height remeasurement. Observe natural content boxes and style/font changes in addition to the fixed frame. font-green.log passes width/font/zoom and pane-scroll checks. No expected values, timeouts, retries or parity baselines weakened.

The presentation specification is an explicit operator product decision. Existing ordinary/event behavior and differential graph/editor corpus remain required checks, not a claim that the new visual design is upstream behavior.

