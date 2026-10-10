## ADDED Requirements

### Requirement: The left sidebar boundary is pointer-resizable within bounded limits

Hovering the right edge of the left sidebar SHALL paint a thick bright band over the boundary with
the horizontal-resize cursor, applying and removing both with a quick 200ms fade and no delay.
Pressing and dragging the boundary SHALL resize the sidebar live within the bounded range defined
below.

#### Scenario: Hover paints the boundary quickly and fades it quickly

- **WHEN** the pointer rests on the sidebar's right boundary for about 400ms
- **THEN** the boundary shows a wide bright band and the horizontal-resize cursor
- **AND** after the pointer leaves and about 400ms pass, the band is gone again

#### Scenario: Dragging right stops at the 70% cap

- **WHEN** the boundary is dragged far to the right of 70% of the window width
- **THEN** the released sidebar width equals 70% of the window's inner width

#### Scenario: Dragging left stops where the calendar fits completely

- **WHEN** the boundary is dragged far to the left
- **THEN** the released width keeps the journal calendar — its own horizontal paddings plus the
  panel's inner padding — fully visible inside the sidebar area
- **AND** neither the document nor the main pane gains a horizontal scrollbar

#### Scenario: The boundary stays under the pointer at any zoom level

- **WHEN** the shell is zoomed above one and the boundary is dragged to a pointer position
- **THEN** the released boundary sits within 2px of the released pointer, with no jump on grab or
  during the drag

### Requirement: The calendar strip shows as many months as fit

The journal calendar area SHALL render a strip of month boxes driven by the sidebar's width: one
month when only one fits, current plus next when two fit, previous, current and next when three
fit. All months share ONE header — the singular cursor label and the same previous/next buttons —
and each box keeps its full content visible (no clipped stationary months). At the default sidebar
width this renders exactly today's single full-width calendar.

#### Scenario: One month at the default width

- **WHEN** the sidebar sits at its default width
- **THEN** exactly one calendar month renders, filling the panel content width like before the
  strip existed

#### Scenario: Two months once the width allows it

- **WHEN** the sidebar is dragged wide enough for two months but not three
- **THEN** exactly the current and the next month render side by side

#### Scenario: Three months at wide widths

- **WHEN** the sidebar is dragged wide enough for three months
- **THEN** exactly the previous, current and next month render side by side

#### Scenario: Navigation stays a single shared header

- **WHEN** several months are visible at once
- **THEN** there is still exactly one cursor label and exactly one pair of previous/next month
  buttons, and they shift every visible month together

### Requirement: The main pane never scrolls horizontally

The main pane SHALL never present a horizontal scrollbar, whatever its content does: content wider
than the pane is clipped, and horizontal wheel input cannot scroll it.

#### Scenario: An unbreakable token cannot widen the pane

- **WHEN** a committed block contains one very long unbroken token
- **THEN** the main pane's computed horizontal overflow is hidden and horizontal wheel input leaves
  its scroll position at zero
