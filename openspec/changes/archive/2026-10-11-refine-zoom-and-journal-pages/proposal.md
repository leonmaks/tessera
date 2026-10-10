# Proposal — refine-zoom-and-journal-pages

## Why

The operator handed eleven verbatim requirements (2026-10-10, recorded in `design.md`) across four
fronts. Zoom today is «отвратительно»: a probe against the running shell proves the viewport-locked
layout ignores root zoom (at zoom 1.3 the app renders 936 px tall in a 720 px viewport and the bottom
is clipped away; at 0.7 it leaves a dead band), and every wheel event counts as a full 0.1 step, so a
trackpad glide slams into the clamp. The `/journal` screen wastes the right side of the pane behind a
max-width, shows block previews uninvited, and has no expand affordances or date icons. The journal
day page indents its bullets away from the left edge and hides fold chevrons inside the flow. Finally,
a block loses all formatting the moment it loses focus because the read-only surface renders plain
text only.

## What Changes

- Zoom: keep the pinned renderer contract (CSS `zoom` on `<html>`, 0.1 grid in [0.5..2.0], settings
  store v2) and fix the two proven defects inside it — viewport-height rules are compensated by
  `--tessera-zoom` so the shell fills the window at every level, and ctrl+wheel deltas accumulate so
  one classic notch (120 units) stays exactly one 0.1 step while trackpads glide.
- Journal feed (`/journal`): padding 20/20/20/28, the feed spans the full pane width and height, an
  entry never previews content until unfolded, each entry gets a 22px chevron fold button, a 40px
  double-chevron «Раскрыть всё» control expands/collapses every entry, and a calendar icon precedes
  each date link.
- Journal day (`/journal/YYYY-MM-DD`): same 20/20/20/28 paddings, a calendar icon before the static
  date title, the bullet column aligned so its button starts at the document's 28px left edge, and
  fold chevrons sized 22px hanging in the left margin strictly before the bullet boundary.
- Block viewing: the read-only surface renders the rich document (marks, headings, hard breaks,
  editor-native lists/quotes as opaque vocabulary, domain tables/columns/details) instead of plain
  text, with the exact same wrapper element and caret translation — formatting no longer disappears
  on blur. React renders every node as elements; no HTML string reaches the DOM.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `editor-ui`: zoom relayouts the whole shell at any level, the journal feed and journal day pages get
  operator geometry with expandable entries and calendar glyphs, the block gutter aligns to the left
  edge with margin-hanging fold chevrons, and read-only blocks keep editor formatting.

## Impact

Renderer-only: `apps/web/src/main.tsx` (zoom application + wheel accumulator, feed markup and state,
day title icon, fold chevrons, read-only branch), new `apps/web/src/rich-readonly-view.tsx`,
`apps/web/src/icons.tsx` (+chevron/double-chevron/calendar glyphs), `apps/web/src/style.css`
(viewport compensation, feed/day/gutter geometry). No graph, worker, protocol, export or persistence
changes; the zoom contract tests stay green unmodified. New red-first specs:
`tests/e2e/zoom-layout.spec.ts`, `tests/e2e/journal-feed-layout.spec.ts`,
`tests/e2e/day-page-layout.spec.ts`, `tests/e2e/block-view-formatting.spec.ts` and unit
`tests/unit/rich-readonly-view.test.ts`.
