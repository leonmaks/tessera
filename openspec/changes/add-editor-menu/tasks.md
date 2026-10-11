# Tasks — add-editor-menu

## 1. Scenarios before code

- [x] 1.1 Red-first `tests/e2e/editor-menu.spec.ts`: M1 view-mode pins (no menu node; 1px outline
      in the background color), M2 edit-entry pins (editable surface, outline exactly
      rgb(89, 122, 97), menu absent), M3 toggle pins (Ctrl+Shift+P shows then hides; synthetic
      «З»/`KeyP` event toggles identically).
- [x] 1.2 Red-first geometry and scroll pins: M4 (menu width == block text width, height within
      1px of the block's line height, bottom above the first line), M5 (first-line Δy == menu
      height on show, restored on hide), M6 (pinned menu top == pane visible boundary under
      scrolled tall content), M7 (caret moved up beneath the pinned menu keeps its line below the
      menu bottom at every step).
- [x] 1.3 Red run evidence recorded before any production edit (6 failed / 1 vacuous-green:
      outlines computed 3px non-background, menu mounted open by default, pill 725px narrower
      than the block, no pinning, no caret correction).

## 2. Renderer implementation

- [x] 2.1 M1/M2 CSS: `.rich-block,.rich-readonly{outline:1px solid #fafbf8}` with the editing
      focus rule repainting the contour rgb(89, 122, 97); append-only cascade.
- [x] 2.2 M3: wrap-level keydown matching `ctrlKey && shiftKey && code === 'KeyP'`, preventDefault,
      toggle `menuOpen`; state resets with each editing pass.
- [x] 2.3 M4–M6: menu rendered as a sticky in-flow first child of `.rich-block-wrap` when open;
      appended overrides retire the absolute floating pill and the expanded-block compact variant
      (full width, top 0, no radius); height set from the edited block's computed line-height.
- [x] 2.4 M7: selectionchange correction while the menu is open — caret client rect vs menu bottom,
      pane scrollTop decreased by the shortfall; one correction immediately after opening.
- [x] 2.5 Standing suites: Ctrl+Shift+P prelude added to the toolbar-driving tests in
      `block-view-formatting.spec.ts` (caught by the first full e2e — role-based lookups evade a
      `.rich-toolbar` grep), `rich-save-boundary.spec.ts` and `session-restore.spec.ts`.

## 3. Verification gates on the branch

- [x] 3.1 Focused new spec green on the shared dev server (7/7).
- [x] 3.2 Standing guards stay green: rich editor, save-boundary, session-restore, app-shell,
      journal/navigation suites (touched suites verified 8/8; the rest via the full e2e in 3.3).
- [x] 3.3 Full chain: typecheck, build:web, fresh-server full e2e (108 passed / 1 skipped after
      the block-view-formatting repair; first run 105/3 exposed the role-based toolbar lookups).
- [x] 3.4 Commit on the branch; merge into `main` only on the operator's explicit word.

## 4. Defect repair — the menu outlives its editing pass (operator observation 2026-10-11)

The operator clicked into another element (page search field) while a block was edited with the
menu shown: the contour/background reverted to view colors but the menu stayed rendered; and
re-entering that same block reopened the menu instantly. Root cause: M2's «resets with each
editing pass» assumed a RichBlock remount per pass, but the per-pass key lives on
`RichBlockEditor`, so `menuOpen` survives passes; and clicking outside never ends the pass in
renderer state (`focus` is cleared only by commit/save paths), while the CSS `:focus` contour
reverts visually — two disjoint notions of «editing».

- [x] 4.1 Red-first: extend `tests/e2e/editor-menu.spec.ts` with the menu-lifetime pins
      (click-away closes МР and ends the pass; re-entry starts closed; menu buttons keep the
      pass). Record the red run before any production edit.
- [x] 4.2 Renderer: end the editing pass when blur leaves the block wrap (relatedTarget outside)
      — settle the draft like any other pass end; ignore focus moves within the wrap so the
      menu's own buttons keep the pass alive.
- [x] 4.3 Renderer: close МР whenever the block is not in an editing pass, making «hidden by
      default on every entry» structural instead of relying on a remount that does not happen.
- [x] 4.4 Focused menu spec green; standing toolbar-driving suites (block-view-formatting,
      rich-save-boundary, session-restore) stay green; typecheck.
- [x] 4.5 Full chain on fresh servers: typecheck OK; build:web OK; fresh-server full e2e
      111 passed / 1 skipped (2026-10-11); vitest 416 passed / 2 red outside this repair —
      `UPSTREAM_PARSER_ORACLE_MISSING` (the carried Phase 03 environment blocker, red before and
      after; `pnpm verify` exits 1 on exactly it — the established carried state, unchanged here)
      and one 60s load timeout in `phase-quality-gate.test.ts` that passes 16/16 standalone.
      The pre-existing phase-control drift (CURRENT_PHASE.md still naming an earlier carrier as
      ACTIVE_CHANGE, flagging every branch commit since 3afddf5) was resolved by the
      operator-directed handoff of 2026-10-11 that re-pointed the control record to this change
      at BASE_COMMIT cd23c6f with a fresh PRE/POST cycle; the machine gate returns to PASS for
      the audited tree.

- [x] 4.6 Machine-validation repair inherited from the previous sync (894c3e0): the main
      `openspec/specs/editor-ui/spec.md` carried two RFC-2119 warnings under `--strict`
      («Settings gathers view preferences…», «The top bar hugs its content» lacked SHALL/MUST),
      failing `openspec validate --all --strict` before this carrier's POST could book
      openSpecVerify PASS. Both requirement sentences gained SHALL — word-level, no semantic
      change; scope widening recorded in CURRENT_PHASE.md rather than discovered later.

§4 evidence: red run 2 failed / 8 passed (both lifetime pins red on the exact operator
observation — МР stayed after clicking the search field; the guard scenario was vacuously green
pre-fix by design), green run 10/10; production edit confined to apps/web/src/main.tsx
(+`onEndPass` wiring, wrap `onBlur` with relatedTarget containment, M9 reset effect).

## 5. Second iteration — МР as an integral element of the block (operator directive 2026-10-11)

The operator directed: move МР inside the block, never cover the block's contour, give the menu's
top corners exactly the block's radius, and propose further integration improvements. Design M10
answers with the `rich-block-wrap--menu` carrier (contour/radius move to the wrap only while the
menu is shown), corner continuity via sibling radius zeroing, focus integrity (mousedown
prevention on the row + Escape closes only the menu) and the light-sage palette — see design M10
for the alternatives and revert paths.

- [x] 5.1 Planning deltas first: delta-spec requirement «The shown menu is an integral element of
      the edited block» (5 scenarios), design M10, this section.
- [x] 5.2 Red-first: three new pins in `tests/e2e/editor-menu.spec.ts` (one contour around menu
      and text with matching top radii and geometric containment; menu-background press keeps
      focus/pass/menu; Escape closes only the menu). Record the red run before any production
      edit.
- [x] 5.3 Implementation: appended CSS block for `rich-block-wrap--menu` (wrap contour/radius,
      surface outline silenced, menu corner radii and palette, sibling radius zeroing); main.tsx
      pass-wrap class binding, `role="toolbar"`, mousedown prevention on the row, Escape branch
      in the shortcut handler.
- [x] 5.4 Focused menu spec green (13/13); standing toolbar suites stay green; typecheck;
      build:web.
- [x] 5.5 Full chain: fresh-server full e2e recorded (114 passed / 1 skipped); typecheck;
      build:web. POST round 1 honestly FAILED two procedural must-fixes — the new delta
      requirement lacked SHALL/MUST (strict validation measured 23 passed / 1 failed) and the
      flip paragraph plus this section had claimed «strict validation green» for bytes where it
      was still red; repaired word-level per the task 4.6 precedent and re-measured
      24 passed / 0 failed. The cycle closed green: confirming fresh read-only POST round 2
      (PASS, mustFix none) over the repaired bytes and the machine-hashed re-booking of both
      reports.
- [x] 5.6 Commit on the branch; archive/merge still gated on the operator's explicit word.

## 6. Third iteration — МР as an inset row beneath the block's corners (operator directive 2026-10-11)

The operator pinned five numeric edits: panel top offset from the block's top = corner radius +
one contour width; panel width = block width minus twice the contour width; horizontal
centering; all four panel corners square; the block's first line shifts down by that same offset
(on top of the standing push-down contract); the rest of the panel's behavior is unchanged.
Planning reference frame recorded with the operator («впритык к контуру»): the block's width
counts the visible contour, so the panel fits the interior snugly — side edges flush with the
contour's inner edges, top edge exactly below the 5px curvature zone (5px below the contour's
inner top edge = 6px below the visible top). See design M11.

- [x] 6.1 Planning deltas first: amended delta-spec requirements (flow geometry + integral
      element), design M11, this section.
- [x] 6.2 Red-first: the M4/M5 geometry pins and the §5 integral-element pin rewritten to the
      new numerics (flush fit, top inset, square corners, push-down grown by the offset). Red run
      recorded before any production edit: 2 failed / 11 passed — geometry inset measured 0
      against required 5, menu radii 5 against required 0; the M5 sum pin stayed green pre-fix by
      its dynamic-inset design (degenerates to the old contract while the inset is 0).
- [x] 6.3 Implementation: the M11 CSS block replacing the M10 radii/sibling rules (panel
      margin-top = block radius, width stays 100% of the wrap border box, corners stay square,
      dead sibling-zeroing pair removed); production edits confined to apps/web/src/style.css.
- [x] 6.4 Focused menu spec green (13/13, after a test-harness-only rectOf fix); standing
      toolbar suites stay green (13/13); typecheck; build:web.
- [x] 6.5 Full chain: fresh-server full e2e recorded (114 passed / 1 skipped); strict OpenSpec
      validation 24 passed / 0 failed; the phase-gate cycle closed green — fresh read-only POST
      pass over the final byte state (VERDICT PASS, mustFix none, three procedural advisories
      resolved at booking: the design M11 overlay-cascade sentence, the proposal's third-iteration
      bullet, these ticks) and machine-hash booking of both reports.
- [x] 6.6 Commit on the branch; archive/merge still gated on the operator's explicit word.

## 7. Defect repair — the contour vanishes below the shown МР (operator observation 2026-10-11)

With the menu shown (Ctrl+Shift+P) the block's contour stayed visible only down to the panel's
bottom edge and disappeared beneath it. Root cause verified on the committed bytes before any
edit: M11 kept the surface's own 1px editing outline alive in the page-background color, and the
surface spans the wrap's full interior (no padding), so that near-white stripe paints over the
wrap's sage contour on every coincident edge — both sides beneath the panel row and the whole
bottom; a descendant's outline paints above its ancestor's at identical geometry. Only the top
band above the surface's box survived. The §6 integral pin asserted the recolor
(`surfaceOutlineColor === BACKGROUND`) instead of the delta-spec scenario's «no longer paints its
own contour» — the test translation enshrined the defect.

- [x] 7.1 Planning deltas first: clarified delta-spec scenario (the surface paints no outline of
      its own — outline-style none, not a background-colored stripe), design M12, this section,
      control-record flip to IMPLEMENTATION.
- [x] 7.2 Red-first: the §5 integral-element pin strengthened — computed outline-style of the
      surface while the menu is shown must be none, and the surface's border box pinned flush
      with the wrap's on left/right/bottom (the collision geometry that makes any positive-width
      surface outline paint over the contour). Red run recorded before any production edit:
      1 failed / 12 passed — the strengthened pin measured surfaceOutlineStyle «solid» against
      required «none».
- [x] 7.3 Implementation: the recolor rule (shipped 1ee9f68 by the second iteration, carried
      through M11 verbatim — see the correction in design M12) replaced by
      `.rich-block-wrap--menu .rich-block{outline:none}`; production edits confined to
      apps/web/src/style.css.
- [x] 7.4 Focused menu spec green (13/13); standing toolbar suites stay green (13/13);
      typecheck; build:web.
- [x] 7.5 Full chain: fresh-server full e2e recorded (114 passed / 1 skipped); strict OpenSpec
      validation 24 passed / 0 failed; the phase-gate cycle closed green — POST round 1 honestly
      FAILED on a single truthfulness mustFix (the falsified recolor history, repaired inside
      the permitted boundaries per the round-1 record in CURRENT_PHASE.md), confirming fresh
      read-only POST round 2 over the repaired bytes (VERDICT PASS, mustFix none; advisories
      folded into these ticks and disclosed at booking) and machine-hash booking of both reports.
- [x] 7.6 Commit on the branch; archive/merge still gated on the operator's explicit word.

## 8. Focus survives application switches (operator directive 2026-10-11)

The operator fixed the focus design rules: navigating between the app's elements moves the focus
styles off the previous element onto the new one; switching to another application changes
nothing inside the app — the МР state and the edited block's focus styles included; returning
restores focus to the last logical element while it is still available and not taken by another
control; the Electron developer tools count as another application. This overturns the carried
iteration-1 advisory that read window deactivation as pass-ending: the superseded
`endPassOnOutsideBlur` (HEAD e81e66a) treated a null relatedTarget (the event shape a
deactivation delivers) as an outside blur and ended the pass — a booked red-first delta.

- [x] 8.1 Planning deltas first: new delta-spec requirement «Focus survives application switches
      and follows in-app navigation» (three scenarios; the navigation scenario maps onto the
      existing entering/click-away pins), design M13, proposal bullet, this section,
      control-record flip to IMPLEMENTATION.
- [x] 8.2 Red-first: two new pins in `tests/e2e/editor-menu.spec.ts` — a null-target focusout
      (the exact event shape a window deactivation or the Electron DevTools deliver) leaves the
      pass, МР and the sage contour untouched; after a focus drop while inactive, the window
      focus event restores focus to the edited surface with МР intact. Red run recorded before
      any production edit: 2 failed / 13 passed — both new pins red because the superseded
      handler ended the pass on the null-target blur (МР unmounted, toolbar count 0) and no
      restore existed.
- [x] 8.3 Implementation: `apps/web/src/main.tsx` — `endPassOnOutsideBlur` tolerates a null
      relatedTarget (deactivation) and only a real outside element ends the pass; a window-focus
      restore effect returns focus to the edited surface while the pass is active, the surface is
      still available and no other control holds focus.
- [x] 8.4 Focused menu spec green (15/15); standing toolbar suites stay green (13/13);
      typecheck; build:web (new JS hash — the production edit entered the bundle).
- [x] 8.5 Full chain: fresh-server full e2e recorded (116 passed / 1 skipped); strict OpenSpec
      validation 24 passed / 0 failed; the phase-gate cycle closed green — fresh read-only POST
      pass over the final byte state (VERDICT PASS, mustFix none; five non-blocking advisories
      resolved at booking: design M13's wording widened from «deactivation only» to any
      targetless blur per the requirement's own text, the booking-time present tense lowered to
      past for the superseded bytes in this preamble and in the control record, the unpinned
      never-stolen branch and the SVG-holder edge judged acceptable and disclosed) and
      machine-hash booking of both reports.
- [x] 8.6 Commit on the branch; archive/merge still gated on the operator's explicit word.

## 9. The held-focus contract is general — menu hidden included (operator defect report 2026-10-11)

With МР shown the switch contract held because the wrap paints contour and background
unconditionally; with the menu hidden both colors rode solely on live `:focus` matching, so a
real deactivation (another application or docked DevTools, page still visible) stripped them —
and the directive was written about ALL focused elements. Design M14: an app-level held-focus
controller (freeze on targetless focusout and window blur, paint via mirrored
`[data-focus-held]` rules, restore on window focus, unfreeze on any real focusin), independent
of React components and of МР; pass semantics untouched.

- [x] 9.1 Planning deltas first: the focus requirement extended to every focusable element
      (two new scenarios: menu-closed contour/background; any element holds its styles and
      regains focus), design M14, proposal bullet, this section, control-record flip to
      IMPLEMENTATION.
- [x] 9.2 Red-first: two new pins in `tests/e2e/editor-menu.spec.ts` — with the menu hidden the
      surface keeps its sage contour and light-sage background across a deactivation-shaped
      targetless loss (a real `.blur()` withdraws `:focus`, unlike the §8 synthetic dispatch);
      the sidebar search field keeps its focus ring across the switch and regains focus on
      return. Record the red run before any production edit.
- [x] 9.3 Implementation: `apps/web/src/main.tsx` — the held-focus bootstrap controller;
      `apps/web/src/style.css` — the mirrored `[data-focus-held]` rules with the МР-contour
      guard.
- [x] 9.4 Focused menu spec green (17/17); standing toolbar suites stay green (13/13);
      typecheck; build:web.
- [x] 9.5 Full chain: fresh-server full e2e recorded (118 passed / 1 skipped); strict OpenSpec
      validation 24 passed / 0 failed; the phase-gate cycle closed green — fresh read-only POST
      pass over the final byte state (VERDICT PASS, mustFix none; four non-blocking advisories
      resolved at booking: the §8 blind-spot attribution narrowed to its two mechanisms, the
      style.css specificity comment corrected, the programmatic-blur-without-deactivation edge
      and the readonly-mirror source-order dependence judged acceptable and disclosed) and
      machine-hash booking of both reports.
- [x] 9.6 Commit on the branch; archive/merge still gated on the operator's explicit word.
