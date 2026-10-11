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
When shown, the menu SHALL sit inside the top of the edited block, horizontally centered: its
top edge SHALL be offset from the block's outer top edge by exactly the block's corner radius
plus the contour width, placing it directly beneath the block's rounded corners; its width SHALL
equal the block's width minus the two contour widths, so its side edges touch the contour's
inner edge without covering the contour line. The menu is one text line tall — the edited
block's own line height — and occupies flow space: showing it SHALL shift the block's first line
down by exactly the menu height plus the menu's top offset from the block, and hiding it SHALL
return that line to its former position.

#### Scenario: Geometry of the open menu
- **WHEN** the menu is shown for a block being edited
- **THEN** its top edge sits the block's corner radius plus the contour width below the block's
  outer top edge, directly beneath the block's corner curvature
- **AND** its width equals the block's width minus the two contour widths, its left and right
  edges flush with the contour's inner edges — horizontally centered
- **AND** its height differs from the edited block's computed line height by no more than 1px
- **AND** its bottom edge sits directly above the block's first text line

#### Scenario: Showing the menu pushes the first line down
- **GIVEN** the caret sits on the first line of a block being edited
- **WHEN** the menu is shown
- **THEN** that line's vertical position increases by exactly the menu height plus the menu's
  top offset from the block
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

### Requirement: Focus survives application switches and follows in-app navigation
While the user navigates between the application's own elements, the focus styles SHALL move off
the previously focused element onto the newly focused one. Switching to another application SHALL
NOT change anything inside the application: the editing pass, the shown menu, the element states
and the focus styles SHALL stay untouched — a focus loss that carries no new in-application
target (a window deactivation, which is also how the Electron developer tools take focus) SHALL
be treated as an application switch, never as the end of the editing pass. Returning to the
application SHALL restore focus to the element that owned it before the switch whenever that
element is still available and focus has not been taken by another control. The switch contract
SHALL hold for every focusable element of the application, with the editor menu shown or hidden:
across the whole switched-away interval the held element's focus styles SHALL keep painting
exactly as before the switch — a real deactivation stops the browser's own :focus matching, and
the element regains real focus on return under the same availability and not-taken conditions.

#### Scenario: Navigating between elements moves the focus styles
- **GIVEN** an element holds the focus styles (an active editing pass)
- **WHEN** the user navigates to another element of the application
- **THEN** the previous element loses its focus styles and the new element gains them

#### Scenario: Switching to another application changes nothing
- **GIVEN** a block is being edited with the menu shown
- **WHEN** the application window is deactivated — a focus loss with no in-application target,
  whether by switching to another application or to the Electron developer tools
- **THEN** the editing pass continues, the menu stays shown, and the block keeps its focus styles

#### Scenario: Returning restores focus to the still-available element
- **GIVEN** a pass was active before the switch and the window focus dropped while inactive
- **WHEN** the application window is activated again
- **THEN** focus returns to the edited surface while it is still available and the menu stays
  shown
- **AND** focus is never stolen from another control that holds it at that moment

#### Scenario: Switching with the menu closed keeps the block's contour and background
- **GIVEN** a block is being edited with the menu hidden
- **WHEN** the application window is deactivated — the same targetless focus loss
- **THEN** the block's contour stays painted rgb(89, 122, 97) and its background stays
  rgb(242, 245, 238) through the whole switched-away interval, exactly as when the menu is shown

#### Scenario: Every focused element keeps its styles and regains focus on return
- **GIVEN** any focusable element of the application holds focus (for example the page search
  field)
- **WHEN** the application window is deactivated and activated again
- **THEN** the element's focus styles stay painted unchanged through the switched-away interval
- **AND** focus returns to that element while it is still available and has not been taken by
  another control

### Requirement: The shown menu is an integral element of the edited block
While shown, the menu SHALL render inside the edited block's own visual box: the block's 1px
contour wraps the menu together with the text surface as one outline, the menu SHALL never paint
over that contour line — its side edges touch the contour's inner edge from inside — and all four
of the menu's corners SHALL be square, because the panel begins exactly where the block's rounded
corners end. The menu row SHALL keep the push-down contract of the flow geometry requirement, and
interacting with the menu itself SHALL never steal the edited surface's focus.

#### Scenario: One contour wraps the menu and the text
- **GIVEN** a block is being edited with the menu shown
- **THEN** the block's editing container carries the 1px contour painted rgb(89, 122, 97)
- **AND** the text surface paints no outline of its own — computed outline-style none, not an
  outline merely repainted into the background color: the surface spans the container's full
  interior, so any positive-width outline of its own coincides with the container's border box
  on the sides beneath the menu row and on the bottom edge, painting over the contour there

#### Scenario: The menu's corners are square beneath the block's rounded corners
- **GIVEN** a block is being edited with the menu shown
- **WHEN** the computed corner radii are compared
- **THEN** all four of the menu's corner radii are 0 while the edited block's radius stays 5px
- **AND** the menu's top edge lies exactly one block-radius below the contour's inner top edge,
  clear of the block's corner-curvature zone

#### Scenario: The contour line is never covered
- **GIVEN** a block is being edited with the menu shown
- **THEN** the menu's bounding box lies within the editing container's border box on every side,
  so the 1px contour drawn outside that box stays fully visible around the menu row too
- **AND** the menu's left and right edges are flush with that box's edges — the horizontal
  clearance on each side is below 1px — so the panel spans the full interior between the
  contour lines

#### Scenario: Pressing the menu row itself keeps the editing pass intact
- **GIVEN** a block is being edited with the menu shown
- **WHEN** the user presses the menu row's background (not one of its buttons)
- **THEN** the edited surface keeps DOM focus, the pass continues, and the menu stays shown

#### Scenario: Escape closes only the menu
- **GIVEN** a block is being edited with the menu shown
- **WHEN** Escape is pressed
- **THEN** the menu hides while the block remains in its editing pass
- **AND** Ctrl+Shift+P shows the menu again in the same pass
