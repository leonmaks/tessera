# Editor UI delta

## MODIFIED Requirements

### Requirement: The block gutter aligns bullets to the left edge

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
On the document canvas the bullet button of a top-level block SHALL start exactly at the 28px left
content edge, nested rows keep their relative indent, and a parent block's fold chevron SHALL be a
22px control hanging in the left margin strictly before the bullet boundary at every depth.

#### Scenario: Bullet column starts at the document's left edge
- **WHEN** a page shows its top-level blocks
- **THEN** the first bullet button's left edge sits within 1px of the 28px content boundary

#### Scenario: Fold chevron hangs left of the bullet boundary
- **WHEN** a block holds children
- **THEN** its fold button is 22px wide and its right edge stays before that row's bullet's left edge

### Requirement: Block contour is invisible in view mode and sage in edit mode

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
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

### Requirement: The shown menu owns the top of the edited block

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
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

### Requirement: The menu lives only inside the editing pass

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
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

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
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

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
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

### Requirement: Pass switches keep block geometry at any nesting depth

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
When an editing pass ends — by clicking another block, by the outside-click exit, or otherwise —
the former block's read-only surface SHALL render every visual line of its content inside its
own row box: no imperative or leftover style may clip it, and its row SHALL occupy the full
height of that content so that following rows (children included, at any nesting depth) never
paint over it. Within an open pass, showing or hiding the editor menu SHALL NOT rebuild the
editing surface — the element owning the caret keeps its DOM identity across the menu toggle.

#### Scenario: Entering a child from a parent pass with the shown menu keeps the parent's height
- **GIVEN** an editing pass over a multi-line parent block with children and the editor menu
  shown
- **WHEN** the primary button clicks one of its child blocks below
- **THEN** the parent renders read-only at the full height of all its lines — its read surface
  is not clipped to one line height
- **AND** every child row sits entirely below the parent's painted content, covering nothing

#### Scenario: The outside-click exit with the shown menu keeps the same geometry
- **GIVEN** an editing pass over a multi-line block with the editor menu shown
- **WHEN** the primary pointer button is pressed on empty page space outside the block's wrap
- **THEN** the read-only block keeps the full height of all its lines after the pass ends

#### Scenario: No clipped read surface remains anywhere on the page after a pass switch
- **GIVEN** nested blocks several levels deep where an ancestor holds the editor menu shown
- **WHEN** the primary button clicks a block in another branch of the tree
- **THEN** every row on the page satisfies its own content height — no read surface reports
  content taller than its visible box, and no two rows overlap vertically

#### Scenario: Toggling the menu inside a pass keeps the editing surface
- **GIVEN** an editing pass over a block with the caret placed in typed text
- **WHEN** Ctrl+Shift+P shows the menu and then hides it again
- **THEN** the editing surface keeps the same DOM element and the caret stays where it was

## ADDED Requirements

### Requirement: Basic journal blocks have three independent content views
The plain block list of every canonical journal day SHALL use the operator-approved TESSERA-BASIC-JOURNAL-BLOCKS presentation, initially showing one visual row per valid block. A fitting single logical row SHALL have no right-side content or fullscreen arrow. A single logical row exceeding available width SHALL show the shared right arrow; multiple logical rows or structural rich content SHALL show the same arrow rotated down. Soft wrapping SHALL NOT change the logical classification. Activation SHALL cycle line, chosen-height preview (initially 84 CSS pixels), full, and line. Preview SHALL show the full wrapping document clipped at the chosen height; full SHALL show all content and an upward arrow. The preview arrow SHALL point down. View preferences SHALL be local and keyed by UUID, survive editing, fullscreen and subtree collapse in this session, and SHALL NOT change canonical content, identity, hierarchy, graph revision or undo. Optional new height preferences MAY reset on reload. Invalid rich input SHALL stay readable without clipping. Width, fonts, indentation and UI zoom SHALL trigger actual overflow remeasurement without changing the preference.

#### Scenario: Three types at the requested date
- **GIVEN** journal 2026-10-14 contains a short row, a long logical row and a multi-paragraph block
- **WHEN** the day is opened
- **THEN** their initial controls SHALL be absent, right and down respectively
- **AND** each valid block SHALL occupy one visual row

#### Scenario: Chosen height survives the view cycle
- **GIVEN** a multiline block manually sized to height H
- **WHEN** its control cycles preview to full to line to preview
- **THEN** the preview SHALL return to H and full SHALL reveal all content
- **AND** the graph snapshot and revision SHALL remain identical

#### Scenario: Editing reveals full content and keeps the preference
- **GIVEN** a journal block in line or chosen-height preview
- **WHEN** its text is activated, edited, saved and the editing pass ends
- **THEN** the editing pass SHALL show the entire document
- **AND** the read surface SHALL return to its prior preference with the final content
- **AND** existing recoverable-draft and rejected-save behavior SHALL remain intact

#### Scenario: Shortcut shares the view transition
- **GIVEN** one selected foldable journal block outside editable text
- **WHEN** Ctrl+Shift+Space is pressed
- **THEN** the same content-view cycle SHALL run for that UUID alone
- **AND** ambiguous selection or editable focus SHALL retain native shortcut behavior

### Requirement: Journal descendant controls and guides reflect the authoritative tree
Only journal blocks with actual graph children SHALL show the native triangular details/summary marker frozen from Unit Card. No journal block SHALL show a circular bullet; the existing semantic selection and drag affordance SHALL remain accessible as a non-circular gutter handle. Descendant visibility SHALL remain independent of own-content state. Nested rows SHALL use existing 26 CSS pixel indentation and 1px vertical ancestor guides. Leaves and parents at every depth SHALL share the same row hover color. No duplicate hierarchy or child-count expansion arrow SHALL be introduced.

#### Scenario: Parent and leaf controls
- **GIVEN** a parent, child and grandchild in a journal day
- **WHEN** the day is displayed and the parent's descendant control is toggled twice
- **THEN** only blocks with children SHALL show the native left triangle
- **AND** descendants SHALL return with their UUIDs and individual view preferences unchanged
- **AND** no circular bullet SHALL be visible at any level

#### Scenario: Uniform leaf hover and semantic selection
- **GIVEN** visible parent and leaf rows at different depths
- **WHEN** each is hovered or its gutter handle is used
- **THEN** each content wrapper SHALL use the same pale blue hover
- **AND** selection and drag SHALL retain the existing semantic operation path
- **AND** guides SHALL follow derived depth rather than becoming stored graph entities

### Requirement: Journal block height is resized through its bottom underline
Each basic journal content wrapper SHALL show only a 1px gray bottom line matching the ancestor-guide thickness, including during editing. It SHALL NOT show a top or side contour or a corner resize grip. Hovering or keyboard focusing its full-width bottom-edge handle SHALL paint a 4px blue underline without layout movement and use ns-resize. Reading-mode drag SHALL resize in CSS pixels with measured rendering scale, bounded between one row and 6000 CSS pixels. Pointer capture SHALL continue the gesture outside the row and SHALL be cleaned up on release, cancellation, lost capture, window blur and unmount. Up/Down SHALL resize by one measured line, Shift triples that step, Home chooses line and End full. Resizing SHALL NOT activate editing, settle another draft, issue a graph command or alter selection. The main panel SHALL scroll when needed, with no nested block scrollbar or horizontal panel overflow.

#### Scenario: Bottom edge drag is local and scale aware
- **GIVEN** a saved journal block at a non-default UI zoom
- **WHEN** its lower edge is dragged and released outside the row
- **THEN** its chosen height SHALL follow pointer distance divided by measured scale
- **AND** all content, revisions, UUIDs, selection and tree relationships SHALL remain unchanged

#### Scenario: Cancellation leaves a usable interface
- **GIVEN** an active bottom-edge drag
- **WHEN** pointercancel, lost capture or window blur occurs
- **THEN** the drag and blue active state SHALL end
- **AND** subsequent normal text activation and resizing SHALL remain available

#### Scenario: Keyboard sizing and large content
- **GIVEN** the bottom-edge handle is focused on a multiline journal block
- **WHEN** Down, Shift+Down, Home and End are used
- **THEN** the handle SHALL perform the documented bounded transitions
- **AND** tall full content SHALL scroll within the main panel with following rows entirely below it
- **AND** no corner grip or full contour SHALL appear
