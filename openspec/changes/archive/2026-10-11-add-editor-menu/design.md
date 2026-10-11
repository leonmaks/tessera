# Design — add-editor-menu

Operator brief (2026-10-11), items mapped to round pins M1–M7:

- **M1 — View mode (operator item 1).** Outside an editing pass the menu is not rendered at all
  (already true — the toolbar mounts only in the focused block's wrap; now pinned by a test), and
  every block surface carries `outline: 1px solid` the page background `#fafbf8`, so the contour
  exists geometrically but is invisible. Outline (not border) keeps layout identical between view
  and edit — activation shifts nothing.
- **M2 — Edit entry (operator item 2).** Activation swaps the read-only surface for the TipTap
  editor inside the same `.rich-block-wrap`; the shared `.rich-block:focus` rule repaints the
  outline to exactly rgb(89, 122, 97) — the house sage already fixed by S15. The menu mounts
  hidden: RichBlock owns a `menuOpen` state defaulting to false, reset on every new editing pass
  (correction 2026-10-11: «remounts per pass» was wrong — the per-pass key lives on
  `RichBlockEditor`, not RichBlock, so `menuOpen` survived passes; the reset is now structural,
  see M9).
- **M3 — Toggle (operator item 3).** The wrap's keydown handler matches
  `ctrlKey && shiftKey && e.code === 'KeyP'` — physical-position matching, the layout-independent
  part of the contract. A Russian layout produces «З» on that key; the delta spec pins a synthetic
  event with `key: 'З', code: 'KeyP'` proving the character layer is ignored. Ctrl only (no Meta):
  the operator named Ctrl explicitly.
- **M4 — Geometry (operator item 4).** The existing `.rich-toolbar` keeps its seven actions and is
  re-homed as a sticky in-flow first child of `.rich-block-wrap`: `position: sticky; top: 0;
  width: 100%; left: 0; border-radius: 0`, replacing the former absolute floating pill
  (`top:-38px`, compact width — overridden by the appended M block per the append-only cascade).
  Height is measured at open time from the edited surface's computed line-height (16px × 1.75 =
  28px today), honoring the operator's «height ≈ one line of the current block» with the exact
  measured value rather than a hard-coded 28px. The expanded-block variant rule
  (`.block-row.max [data-max]>.rich-toolbar`) is overridden back to full-width sticky at top 0.
- **M5 — Push-down (operator item 5).** Because the menu is in normal flow above the text, showing
  it adds exactly its height above the first line — the operator's «смещается вниз на высоту меню»
  falls out of the box model. Pin: first-line Δy == menu height ±1 on show and back on hide.
- **M6 — Sticky pin (operator item 6).** `sticky; top: 0` pins the menu to the scrollport of the
  pane that scrolls the block: `main` normally, the `.block-row.max` overlay in expanded mode.
  When the block's top has scrolled above the visible boundary, the menu stays clamped there —
  «прибивается к границе видимости окна». No JS for this case.
- **M7 — Caret guarantee (operator item 7).** While `menuOpen`, a `selectionchange` listener maps
  the caret through `getSelection().getRangeAt(0)` to client coordinates and compares against the
  menu's bottom edge; when the caret would sit beneath it, the pane's `scrollTop` decreases by the
  shortfall — content moves down, the caret line lands entirely below the menu. Runs once right
  after opening too (the sticky case can cover the caret the moment the menu appears). Exact
  minimal correction rather than quantized line steps: the observable contract is «caret never
  under the menu», and one arrow-up press displaces the caret by one line anyway.
- **M8 — Click-away ends the pass (defect report 2026-10-11).** The renderer owned two disjoint
  notions of «editing»: the CSS `:focus` contour, which follows real DOM focus, and the
  app-level `focus` state, which only commit/save paths clear. Clicking the page search field
  left the block half-edited — view-mode colors with the menu still rendered. Now the wrap
  handles blur: when the new focus target (`relatedTarget`) lands outside the wrap, the pass
  ends the way a commit ends it — the draft settles through the serial save queue and `focus`
  clears. Blur targets inside the wrap (the menu's buttons) are ignored, otherwise every toolbar
  press would kill its own pass.
- **M10 — The menu is an integral element of the block (operator directive 2026-10-11, second
  iteration).** While shown, the menu becomes the first internal row of the block's own visual
  box instead of a bar floating above it. The editing wrap carries a `rich-block-wrap--menu`
  class exactly while `menuOpen` is true, and in that state the block identity moves to the wrap:
  the 1px sage contour and the 5px radius paint the wrap, so one outline wraps menu and text
  together and the surface's own outline is silenced (correction 2026-10-11, fourth iteration:
  the shipped rule recolored it to the page background and kept its 1px width — no transparent
  rule ever shipped on this branch; see M12) — without it
  the surface's sage ring would cut through the middle of the composite block. The contour line
  itself can never be covered because CSS outlines draw outside the border box while every child
  stays inside it; no `overflow:hidden` anywhere on the wrap, which would kill the sticky pin
  (M6). Corner continuity: the menu takes `border-radius:5px 5px 0 0` (the block's exact radius
  on its two top corners), the adjacent-sibling rule zeroes the surface's top corners while the
  menu is present, and the surface keeps its 5px bottom corners — the rounded shape runs through
  the whole composite. The menu row adopts the block's vocabulary: light-sage surface `#e9eee7`
  with `#38523a` icons and `#dfe8d9` hovers (the house sidebar tones) replacing the floating
  pill's dark navy — reverting is a one-line color change if the operator prefers the contrast.
  Focus integrity follows from being a block element: the menu row prevents default on mousedown
  so pressing its background or buttons never steals DOM focus from the edited surface (this also
  retires the PRE advisory about the panel-background click ending the pass), and Escape closes
  only the menu while the pass continues — a standard toolbar affordance, not a pass-ending key.
  The menu also gains `role="toolbar"` for assistive technology. Untouched by design: DOM shape
  (`wrap > [menu?, editor]`), the M4/M5 flow geometry pins, M6 sticky mechanics, M7 caret guard
  and the whole M8/M9 lifetime behavior.
- **M11 — The menu is an inset row beneath the block's corners (operator directive 2026-10-11,
  third iteration).** Five numeric edits pinned by the operator: the panel's top offset from the
  block's top equals the corner radius plus one contour width; its width equals the block's
  width minus twice the contour width; it stays horizontally centered; all four corners are
  square; the first text line shifts down by the same offset the panel moved (on top of the
  standing push-down contract); everything else stays as shipped. Reference frame settled with
  the operator at planning («впритык к контуру»): «ширина блока» counts the visible contour, so
  the arithmetic resolves to a snug interior fit — the wrap's border box IS the interior between
  the two contour lines (outlines draw outside it), hence `width: 100%` makes the panel's side
  edges touch the contour's inner edge from inside without covering it, and `margin-top: 5px`
  (the block radius) puts its top edge exactly where the 5px corner curvature ends — 6px below
  the visible top. Square corners follow mechanically: the panel begins beneath the curved zone,
  so the base `border-radius: 0` stands and M10's `5px 5px 0 0` is retired. The push-down grows
  by the inset for free — flow adds the margin above the panel slot, so the first-line Δy becomes
  menu height + top inset, measured on the wrap's box, and hiding restores it exactly. Retired
  with this change: M10's adjacent-sibling top-corner zeroing pair, which the round-2 review had
  already proven inert (the surface mounts one level deeper than the wrap, so the sibling
  selectors never matched) — and with the panel starting below the curvature the surface's top
  corners stay 5px and legitimately visible. Untouched: palette, focus integrity (mousedown
  prevention), Escape semantics, sticky pin M6 (when stuck, the menu still clamps to the pane's
  visible boundary at top 0), caret guard M7, the whole M8/M9 lifetime. Deliberately untouched in
  the expanded-block overlay: the appended M4–M6 override (`.block-row.max [data-max]>.rich-toolbar{
  position:sticky;top:0;left:0;width:100%;margin:0}` — same specificity as the legacy compact line
  above it, later source position wins) keeps the overlay's toolbar full-width sticky at top 0 and
  carries a margin declaration of its own, so the new inset margin cannot reach the overlay; the
  M10 palette continues to apply there through the descendant button/background rules. No delta
  scenario pins the overlay geometry. Correction booked with the POST pass (round-2's compact-
  placement description was based on the outranked legacy line). Revert path: drop the M11 rules
  and restore the M10 radii line.
- **M12 — The contour is never painted over (operator defect report 2026-10-11, fourth
  iteration).** With the menu shown the block's contour vanished below the panel's bottom edge.
  Root cause: M11 silenced the surface's own editing outline by recoloring it to the page
  background while keeping its 1px width, and the surface spans the wrap's full interior (no
  padding), so on every coincident edge — both sides beneath the menu row and the whole bottom —
  that near-white stripe rode exactly on top of the wrap's sage outline and erased it; a
  descendant's outline paints above its ancestor's at identical geometry. The contour survived
  only above the surface's box — the top band ending at the panel's bottom edge, the operator's
  observation verbatim. Fix: `.rich-block-wrap--menu .rich-block{outline:none}` — the surface
  paints no outline at all while the wrap owns the block identity, so the wrap's 1px sage stays
  the sole contour around menu and text. Dropping `:focus` from the selector is deliberate: the
  rule must also silence the base M1/M2 view stripe in any instant the surface is not focused,
  and its (0,2,0) specificity at a later source position outranks the equal-specificity
  `.rich-block:focus` without touching anything else. The §6 pin asserting
  `surfaceOutlineColor === BACKGROUND` cased the defect — it enshrined the recolor as the
  contract where the delta-spec scenario said «no longer paints its own contour»; the pin now
  asserts computed outline-style none plus the surface's flush coincidence with the wrap on
  left/right/bottom — the collision geometry that makes any positive-width surface outline
  lethal. Historical correction (POST round 1, verified against git bytes by the reviewer): the
  opaque near-white recolor predates M11 — it was introduced by the second iteration's commit
  1ee9f68 and carried through M11 verbatim; no transparent silencing rule ever shipped on this
  branch, so the pixel loss existed latently since the second iteration under the same
  coincident-edge geometry, hidden until the operator's observation, and the §5/§6 pin enshrined
  it by asserting the computed color instead of the paint fact. Revert path: none for the recolor
  — it must not return while the wrap carries the contour.
- **M13 — Focus survives application switches (operator directive 2026-10-11, fifth
  iteration).** The operator fixed the focus contract: in-app navigation moves the focus styles;
  switching to another application changes nothing inside this one — the pass, the shown МР and
  the edited block's focus styles included; returning restores focus to the last logical element
  while it is still available and no other control has taken focus; the Electron developer tools
  are just another application. This overturns the carried iteration-1 advisory that read
  Alt+Tab/window deactivation as pass-ending. Mechanism, on today's bytes: a window deactivation
  reaches the renderer as a `focusout` whose `relatedTarget` is null (the exact shape observed
  when §4 shipped — passes died on Alt+Tab), while every real in-app navigation to a focusable
  element delivers a non-null target — and the booking-time phrasing that could read «null
  target ⇔ window deactivation» was widened at booking per the round review: the requirement is
  written about «a focus loss that carries no new in-application target», so ANY targetless blur
  (a deactivated window, the DevTools focus takeover, a focus drop onto non-focusable chrome)
  stays benign under this contract, and only a real outside element still ends the pass (the
  §4 click-away pin guards this negative). For the rare
  case the window focus drops outright while inactive (`document.activeElement` falls to body),
  a window-focus listener registered while the block owns the active pass restores focus to the
  edited surface with `preventScroll` — «последний логичный элемент... если он по-прежнему
  доступен» — and deliberately does nothing when another element holds focus at that moment
  («фокус не был перенесен на другой контрол»). The listener lives inside the RichBlock that
  owns the pass, so ending the pass tears it down with the component state; `preventScroll`
  keeps the return from jumping the page. DevTools equivalence needs no separate branch:
  docked or undocked DevTools take the renderer's focus exactly like another application (null
  target), so the same tolerance and the same restore cover them — the honest executable evidence
  for the OS-level switch itself stays the synthetic null-target `focusout`/window-`focus` pins
  (deterministic, precedented by the layout-independent shortcut pin), because the e2e harness
  cannot reliably produce a real OS activation change; the operator verifies the live Alt+Tab /
  DevTools feel himself, per the standing practice that his hands-on observation outranks the
  harness. Untouched: the §4 lifetime semantics for real targets, M9 reset, sticky/palette/
  geometry, caret guard. Revert path: drop the null-tolerance line and the restore effect — the
  pass then dies on deactivation again, which the operator has now forbidden.
- **M14 — The held-focus contract is general (operator defect report + directive reminder
  2026-10-11, sixth iteration).** The operator confirmed the §8 behavior correct with МР shown,
  but observed that with the menu hidden switching to another application strips the focused
  block's contour and background — and reminded that the directive was written about ALL
  focused elements, not only blocks with the menu. Root cause verified on the committed bytes:
  with МР shown the wrap paints contour and background unconditionally
  (`rich-block-wrap--menu`, the M11 CSS block), so the visuals survive whatever the browser does
  underneath; with the menu hidden both colors ride solely on live `:focus` matching
  (`rich-block:focus` background and sage outline), and a real deactivation — another
  application or the docked Electron developer tools, which leave the page visible — stops that
  matching, so the sage outline falls back to the near-white view stripe and the light-sage
  background disappears. The §8 harness pins could not catch this by either of their two
  shapes — the first dispatched a synthetic `focusout`, which never withdraws `:focus`, and the
  second used a real blur but ran with the menu shown, where the wrap paints contour and
  background unconditionally — so the reviewer's «Chromium keeps matching
  :focus» grounding held for those event shapes, not for the live feel the operator
  observes; his observation is authoritative per standing practice. Mechanism — an app-level
  held-focus controller installed once at renderer bootstrap, independent of React components
  and of МР: (1) freeze — every focus loss that carries no in-application target (capture-phase
  `focusout` with a null relatedTarget) marks the losing element with `data-focus-held` and the
  root with `data-window-inactive`; a window `blur` additionally freezes `document.activeElement`,
  so the contract holds whether or not the engine delivers an element-level event before
  withdrawing `:focus`; detached elements are never frozen; (2) paint — mirrored CSS rules give
  every element that owns focus styles the identical computed colors under `[data-focus-held]`,
  so the switched-away frame is visually identical to the focused one; the rich surface's mirror
  keeps `outline: none` while the wrap carries the МР contour, because the M12 invariant (the
  surface never paints over the wrap's contour) outranks the mirror; (3) restore — on window
  `focus` the controller refocuses the held element with `preventScroll` when it is still
  connected and focus rests on body/documentElement/null, never stealing from a control that
  took it, then clears both marks; any real `focusin` clears them too, so in-app navigation
  keeps moving the styles per rule 1. Pass semantics untouched: the M13 tolerance and its
  RichBlock-local restore stay (the two restores are idempotent); no pass ends on a targetless
  loss. Revert path: remove the bootstrap controller and the mirrored CSS block — the pre-§9
  behavior returns.

Standing tests: `block-view-formatting` (bold, italic, H1 — role-based lookups, so a
`.rich-toolbar` grep missed them and the first full e2e caught all three), `rich-save-boundary`
(list, heading actions) and `session-restore` (expand button) drive toolbar buttons directly — each
gains a Ctrl+Shift+P prelude now that the menu ships hidden. No other suite touches the toolbar.

Verification: red-first `tests/e2e/editor-menu.spec.ts` (7 pins, one per M item; colors, boxes and
coords pinned to computed values), focused suite `dist/red-menu.config.ts` against the shared dev
server on 4189, then typecheck + build:web + fresh-server full e2e.
