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
  together and the surface's own outline is silenced (`outline-color:transparent`) — without it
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

Standing tests: `block-view-formatting` (bold, italic, H1 — role-based lookups, so a
`.rich-toolbar` grep missed them and the first full e2e caught all three), `rich-save-boundary`
(list, heading actions) and `session-restore` (expand button) drive toolbar buttons directly — each
gains a Ctrl+Shift+P prelude now that the menu ships hidden. No other suite touches the toolbar.

Verification: red-first `tests/e2e/editor-menu.spec.ts` (7 pins, one per M item; colors, boxes and
coords pinned to computed values), focused suite `dist/red-menu.config.ts` against the shared dev
server on 4189, then typecheck + build:web + fresh-server full e2e.
