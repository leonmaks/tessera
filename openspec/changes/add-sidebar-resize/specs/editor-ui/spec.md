## ADDED Requirements

### Requirement: The left sidebar boundary is pointer-resizable within bounded limits

Hovering the right edge of the left sidebar SHALL paint a thick bright band over the boundary with
the horizontal-resize cursor, applying and removing both smoothly after a 500ms delay. Pressing and
dragging the boundary SHALL resize the sidebar live within the bounded range defined below.

#### Scenario: Hover paints the boundary lazily and removes it lazily

- **WHEN** the pointer rests on the sidebar's right boundary past the 500ms delay
- **THEN** the boundary shows a wide bright band and the horizontal-resize cursor
- **AND** after the pointer leaves and the same delay passes, the band is gone again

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

### Requirement: The main pane never scrolls horizontally

The main pane SHALL never present a horizontal scrollbar, whatever its content does: content wider
than the pane is clipped, and horizontal wheel input cannot scroll it.

#### Scenario: An unbreakable token cannot widen the pane

- **WHEN** a committed block contains one very long unbroken token
- **THEN** the main pane's computed horizontal overflow is hidden and horizontal wheel input leaves
  its scroll position at zero
