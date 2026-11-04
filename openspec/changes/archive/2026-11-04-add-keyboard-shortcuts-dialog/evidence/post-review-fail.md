# Fresh POST review — FAIL

Reviewer: GPT-6 Codex, frontier model family; exact serving identifier unavailable. Session `/root/shortcuts_post` is fresh and read-only for source, tests, planning and control. Only unique review evidence and immutable review snapshots were written.

## Required repair

**[P2] Restore the actual originating focus control.** `apps/web/src/main.tsx:1151` records `element: editor ?? active`. An editor remains mounted when keyboard focus moves to a control inside its block wrapper, including the journal block resize edge. Opening More/help from that reachable resize control captures `detail: resize` correctly, but closing help focuses the editor instead of the still-connected resize control. `closeShortcutHelp` additionally reapplies the editor range even when the originating focus belonged to a different control. This violates the active delta's previous-reachable-focus requirement and the design's active-element snapshot decision. Capture the actual active focus target and restore the editor range only when that target was the editor. Add a permanent browser regression that focuses the resize edge beside a mounted editor, opens help, dismisses it and checks that the same resize edge regains focus without changing editor identity/document/graph.

The finding follows the executable component lifecycle: BasicBlockView's resize edge is inside RichBlockContent's pass wrapper; `endPassOnOutsideBlur` preserves the pass for targets inside that wrapper. This is not a request to change core focus/graph behavior. The implementer independently confirmed the defect from code and will obtain a failing regression before the narrow approved-scope repair. No repair was performed by this reviewer.

## Other checks and limits

The main/style diff remains within approved imports, local help state, menu/context integration, help pointer/blur guards, dialog mount and scoped CSS. The new catalog is presentation-only, reuses BLOCK_ACTIONS, and describes the existing effective Enter, CtrlZ, CtrlShiftS and CtrlAlt0 precedence without dispatching new commands. No new dependency, graph authority or raw write was introduced. Native modal semantics, search, current/all filtering, geometry clamps and help key isolation are covered by focused checks. No other actionable implementation finding was identified in this pass.

Independent commands passed: architecture boundaries; the two new Vitest files (4 tests, including seed20261019/200); safe phase audit. Independent integrity passed for 583 inherited read-only paths, 9 frozen implementation/test paths, 699 PRE artifacts, all 663 preceding POST fingerprints (main/style resolved through immutable baselines), original Git base and no unexpected scope path. All nine reviewed source/test files, their source-freeze record, planning and current administrative records are snapshotted so this failed review remains immutable after the repair.

Final full verification, browser acceptance, Cucumber and the OpenSpec Verify report were still pending when this defect was identified. This report does not approve any future command or claim that pending acceptance ran. Prior RED/GREEN/build/parity/Electron evidence was inspected where available, but acceptance cannot override the focus defect. No normal app/profile/clipboard operation, restart, commit, archive or transition gate was performed.

POST FAIL. Stop progression, add the regression, repair within the active scope, rerun the required acceptance on a new freeze, and obtain a new fresh read-only POST review. This failure report and its snapshots must remain unchanged.
