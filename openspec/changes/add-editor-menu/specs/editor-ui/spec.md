## ADDED Requirements

### Requirement: Block contour is invisible in view mode and sage in edit mode
Every block carries a 1px outline at all times. Outside an editing pass the outline SHALL be
painted in the page background color, so it is effectively invisible while still reserving its
space. Entering an editing pass SHALL repaint that same 1px contour in rgb(89, 122, 97).

#### Scenario: View mode contour matches the background
- **WHEN** a committed block is displayed outside any editing pass
- **THEN** the editor menu is not rendered anywhere for that block
- **AND** the block's computed outline width is 1px and its color equals the page background color

#### Scenario: Editing pass repaints the contour
- **WHEN** a block enters its editing pass
- **THEN** its computed outline width stays 1px and its color becomes exactly rgb(89, 122, 97)

### Requirement: The editor menu is hidden by default and toggled layout-independently
A block that enters its editing pass SHALL show no editor menu until the user asks for it.
Ctrl+Shift+P SHALL toggle the menu for the block being edited, recognized by the physical key
position of P, so the shortcut works identically on any installed keyboard layout.

#### Scenario: Entering a block leaves the menu closed
- **WHEN** a read-only block is activated into its editing pass
- **THEN** no editor menu is visible for that block

#### Scenario: Ctrl+Shift+P shows and hides the menu
- **GIVEN** a block is being edited
- **WHEN** Ctrl+Shift+P is pressed twice
- **THEN** the menu appears after the first press and disappears after the second

#### Scenario: The shortcut ignores the character layer
- **GIVEN** a block is being edited
- **WHEN** a key event arrives whose physical code is KeyP with Ctrl and Shift held but whose
  produced character belongs to a non-English layout (for example «З»)
- **THEN** the menu toggles exactly as with the English layout

### Requirement: The shown menu owns the top of the edited block
When shown, the menu SHALL sit at the very top of the edited block, span the block's full text
width, and be one text line tall — the edited block's own line height. The menu occupies flow
space: showing it SHALL shift the block's first line down by exactly the menu height, and hiding
it SHALL return that line to its former position.

#### Scenario: Geometry of the open menu
- **WHEN** the menu is shown for a block being edited
- **THEN** its horizontal extent equals the edited block's text width
- **AND** its height differs from the edited block's computed line height by no more than 1px
- **AND** its bottom edge sits directly above the block's first text line

#### Scenario: Showing the menu pushes the first line down
- **GIVEN** the caret sits on the first line of a block being edited
- **WHEN** the menu is shown
- **THEN** that line's vertical position increases by exactly the menu height
- **AND** hiding the menu restores the line to its former position

### Requirement: Text never hides beneath the shown menu
If the edited content has scrolled past the top of the visible pane area, the shown menu SHALL pin
to that visible boundary and remain visible. While the menu is shown, caret movement SHALL never
place the caret or its current line under the menu: the text scrolls down by whole lines just
enough to keep the caret at or below the menu's bottom edge.

#### Scenario: The menu pins to the visible boundary
- **GIVEN** a block taller than the visible pane area with its menu shown
- **WHEN** the pane is scrolled so the block's top edge is above the visible boundary
- **THEN** the menu remains fully visible with its top edge at the pane's visible boundary

#### Scenario: Moving the caret up under the menu keeps it visible
- **GIVEN** the menu is pinned at the visible boundary over a tall block
- **WHEN** the caret is moved upward toward and past the region beneath the menu
- **THEN** the text scrolls down just enough that the caret's line stays entirely below the menu's
  bottom edge
- **AND** at no moment does the caret rest underneath the menu

### Requirement: The menu lives only inside the editing pass
An editing pass ends when the user commits it or when focus leaves the edited surface for an
element outside that block. When a pass ends, the editor menu SHALL not remain rendered; any
later entry into an editing pass — including re-entering the very block that was left with the
menu shown — SHALL start with the menu closed. Focus landing within the edited block's own wrap
(the menu's buttons) SHALL NOT end the pass.

#### Scenario: Clicking another element closes the menu and ends the pass
- **GIVEN** a block is being edited with the menu shown
- **WHEN** focus moves to an element outside the block (for example the page search field)
- **THEN** the menu is not rendered anymore
- **AND** the block has left its editing pass: the surface is read-only again and its contour is
  repainted in the page background color

#### Scenario: Re-entering the same block starts with the menu closed
- **GIVEN** an editing pass ended while the menu was shown
- **WHEN** that same block is activated into a new editing pass
- **THEN** no editor menu is visible for it

#### Scenario: Using the menu's own buttons does not end the pass
- **GIVEN** a block is being edited with the menu shown
- **WHEN** one of the menu's buttons is pressed
- **THEN** the block is still in its editing pass and the menu remains available

### Requirement: The shown menu is an integral element of the edited block
While shown, the menu SHALL render as the first internal row of the edited block's own visual
box: the block's 1px contour wraps the menu together with the text surface as one outline, the
menu SHALL never paint over that contour line, and the menu's two top corners SHALL carry exactly
the block's corner radius. The menu row SHALL keep the push-down contract of the flow geometry
requirement, and interacting with the menu itself SHALL never steal the edited surface's focus.

#### Scenario: One contour wraps the menu and the text
- **GIVEN** a block is being edited with the menu shown
- **THEN** the block's editing container carries the 1px contour painted rgb(89, 122, 97)
- **AND** the text surface inside it no longer paints its own contour (no double contour through
  the block)

#### Scenario: The menu's top corners match the block's corners
- **GIVEN** a block is being edited with the menu shown
- **WHEN** the computed corner radii are compared
- **THEN** the menu's top-left and top-right radii equal the edited block's radius exactly
  (5px each), so the block's rounded shape continues through the menu row

#### Scenario: The contour line is never covered
- **GIVEN** a block is being edited with the menu shown
- **THEN** the menu's bounding box lies within the editing container's border box on every side,
  so the 1px contour drawn outside that box stays fully visible around the menu row too

#### Scenario: Pressing the menu row itself keeps the editing pass intact
- **GIVEN** a block is being edited with the menu shown
- **WHEN** the user presses the menu row's background (not one of its buttons)
- **THEN** the edited surface keeps DOM focus, the pass continues, and the menu stays shown

#### Scenario: Escape closes only the menu
- **GIVEN** a block is being edited with the menu shown
- **WHEN** Escape is pressed
- **THEN** the menu hides while the block remains in its editing pass
- **AND** Ctrl+Shift+P shows the menu again in the same pass
