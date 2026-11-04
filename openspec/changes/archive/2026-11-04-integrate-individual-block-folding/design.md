## Context

This is a transfer of completed reviewed implementation, not new product development. The upstream pin remains be800f171172c259d4dd942346e4d247a0783738. evidence/source-change contains the original final design, scenario map, 19/19 tasks, historical RED/failure/repair records, original fresh PRE/POST and final source verification logs. Those reports qualify their original worktree only, not the updated primary checkout.

## Decisions

The copied 11-requirement, 41-scenario delta is authoritative for this integration. Fold only own text; children and left tree controls stay visible/independent. Short fitting parents gain no right button merely because they have children. Editing and fullscreen temporarily reveal full content and restore preference after exit. Ctrl+Shift+P preserves the existing editor menu/caret; its editing pass has no folding control. The view shortcut remains Ctrl+Shift+Space. Exact safe projection, whitespace/inline first-row handling, opaque canonical preservation and empty Ctrl+Enter settlement are imported with their permanent regressions.

No dependency versions/configuration/skills or original planning artifacts may be overwritten. Hash every preserved file before and after transfer; the only exception is CURRENT_PHASE.md, whose full original bytes are retained in primary-control-before.md before explicit handoff. No stashing, reset, Git checkout replacement, source node_modules copy or wholesale worktree/control copy.

## Bounded integration repair — foreign confirmation

The first full primary UI run exposed a genuine imported regression in the unchanged `tests/e2e/caret-activation-reset.spec.ts:258`: a foreign update arrives while the first renderer keeps its active editor/caret, then untouched Ctrl+Enter returns activation-time text instead of the newer canonical document. The source-focused76 acceptance did not include that standing suite. Preserve its failed run and the independent `/root/folding_transfer_post` P1 assessment; do not accept the earlier aggregate BDD/verify/browser runs as final repaired-source qualification.

Root cause is `RichBlock.passDocument` frozen at activation and selected by the no-mutation confirmation branch. Refresh that ref from the existing current `initial` only while no local mutation has occurred (retaining pending-draft precedence). Do not update the live editor DOM or caret, remount it, change command semantics, alter graph authority or broaden dependency/editor-core/worker scope. After a real mutation the actual editor document continues through the existing commit path. Untouched opaque/canonical preservation and empty-leaf semantic settlement remain required.

Only `apps/web/src/main.tsx` may differ from the captured production source, plus the own Playwright regression and normative BDD feature/steps mapping. Other imported files remain byte-exact. Existing standing caret-reset tests are read-only: never change their expectations or timeout. Add one explicit normative folded-foreign-confirmation scenario under the existing editing override requirement; add its smallest real-browser contract regression, retain RED before the bounded production line, then rerun own regressions and the unchanged standing suite, verify, parity, full BDD/UI and desktop/build/package checks on final repaired source. Source provenance and frozen preserved artifacts remain immutable.

The initial root status flip remained PLANNING because a PowerShell line-end regex omitted CRLF. Fresh PRE and actual phase:pre preceded transfer nonetheless; the control bookkeeping was corrected to IMPLEMENTATION before this repair handoff. Use line-ending-tolerant state writes and re-read the actual operative field. Repair returns to PLANNING for fresh PRE; no earlier state or report is rewritten to imply a transition that did not occur.

PRE reviews the captured source hashes, original gate provenance, prior TDD/BDD regressions and explicit preservation boundaries before target production files are touched. At apply time assert all primary target hashes still match targetBefore and all frozen artifacts still match. Copy the 13 implementation/test files exactly. Append only the documentation additions by comparing the normalized frozen Git base prefix. Original primary planning remains read-only; browser screenshots may create only its two previously absent implemented-*.png evidence files.

Existing BDD and regression tests preceded original production code; no behavior is changed during transfer. A compatibility regression requires a retained failing test and scope-approved repair/fresh PRE, never dependency rollback or expectation weakening.

## Validation and exit criteria

Focused unit/property checks, own folding Playwright, pnpm verify, all parity, full BDD, full browser suite, strict OpenSpec validation, web/desktop builds and portable packaging must pass on the current primary dependencies. Preserve the one previously existing unrelated backlink fixme; no new skips are allowed. Candidate-only product extension is not upstream L5/browser equivalence; existing test-double provenance is unchanged. Recompute all preservation and transferred-file hashes, then fresh read-only POST and actual phase:post. Next phase/archive execution remain disabled.
