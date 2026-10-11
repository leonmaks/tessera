# Proposal

## Why

The block editor's formatting menu currently shows unconditionally while a block is being edited
and floats as a compact pill above the text, where tall content scrolls underneath it and the caret
can hide behind it. The operator defined a precise «Меню редактора» (МР) contract: the menu is a
deliberate, shortcut-revealed bar that owns the top of the edited block, and the text is guaranteed
never to run beneath it.

## What Changes

- View mode: the editor menu is never rendered, and every block carries a 1px outline painted in
  the page background color (visually invisible, but reserves the contour so entering edit does not
  shift layout).
- Entering a block's editing pass switches it to the editable surface, repaints its outline in the
  house sage rgb(89, 122, 97), and leaves the menu hidden by default.
- Ctrl+Shift+P toggles the menu for the block being edited. The shortcut is keyboard-layout
  independent: it is recognized by physical key position (`KeyP`), so English and Russian layouts
  behave identically.
- When shown, the menu is a full-width bar of the edited block, anchored at the very top of the
  block, one text line tall (the edited block's own line height).
- Showing the menu shifts the block's first visible line down by exactly the menu height — the
  menu occupies flow space, it does not cover text.
- If the block's content has scrolled past the top of the visible pane area, the menu pins to that
  visible boundary and stays visible (sticky).
- While the menu is shown, caret movement upward never lets the caret or the current line slip
  under the menu: the text scrolls down just enough (line-wise) to keep the caret below the menu's
  bottom edge.
- Second iteration (operator directive 2026-10-11, design M10): while shown, the menu is the first
  internal row of the block itself — the block's own contour wraps the menu and the text as one
  outline, the menu's top corners carry exactly the block's radius, the contour line is never
  covered, and pressing the menu row (or Escape) never steals the edited surface's focus.
- Third iteration (operator directive 2026-10-11, design M11, superseding the row's geometry
  above): the panel sits one corner radius below the contour's inner top edge — the block's outer
  top plus the radius plus the contour width — directly beneath the rounded corners; it spans the
  interior between the contour lines (the block's width minus the two contour widths), stays
  horizontally centered, and all four of its corners are square; the first text line shifts down
  by that same offset in addition to the menu height.
- Focus contract (operator directive 2026-10-11, design M13): navigating between the application's
  own elements moves the focus styles off the previous element onto the new one; switching to
  another application — including the Electron developer tools — leaves the editing pass, the
  shown menu and every focus style untouched; returning to the application restores focus to the
  last focused element while it is still available and focus has not moved to another control.
- Held-focus generalization (operator defect report 2026-10-11, design M14): the switch contract
  applies to every focusable element with the menu shown or hidden — a targetless focus loss
  keeps each focused element's styles painted unchanged across the switched-away interval and
  real focus returns on activation, closing the menu-hidden gap where the block's contour and
  background vanished because they rode solely on live :focus matching.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `editor-ui`: adds the editor-menu contract — view/edit outlines, hidden-by-default menu, the
  layout-independent Ctrl+Shift+P toggle, sticky full-width one-line geometry with first-line
  push-down, and the caret-never-under-the-menu scroll guarantee.

## Impact

- Renderer only: `apps/web/src/main.tsx` (RichBlock: menu visibility state, shortcut handling,
  sticky rendering, caret scroll correction) and `apps/web/src/style.css` (outline rules, menu
  geometry overriding the former floating pill, expanded-block variant).
- No domain, graph, persistence, protocol or plugin surface changes; no compatibility-level
  impact; nothing to migrate and rollback is a plain revert.
- Standing e2e that click toolbar buttons (`rich-save-boundary`, `session-restore`) gain an
  explicit menu-opening step because the menu is now hidden by default.
- Upstream evidence: none required — this is an operator-defined product deviation from DB-Logseq
  (Logseq has no such menu contract); parity fixtures are the red-first Playwright pins themselves.
