# Spec Delta

## ADDED Requirements

### Requirement: Neighbor blocks are created from the editing pass keyboard
Within an editing pass the renderer SHALL create neighbor blocks from the keyboard, recognized
by physical key codes: Ctrl+Shift+Down inserts a new empty block below the edited one — its
first child when the edited block has children, otherwise the next sibling — and Ctrl+Shift+Up
inserts one above as the previous sibling. After either insertion focus and the caret SHALL
land on the new block, and a collapsed ancestor of it SHALL be expanded so it is visible.

#### Scenario: Ctrl+Shift+Down creates the next sibling
- **GIVEN** an editing pass over a block without children
- **WHEN** Ctrl+Shift+Down is pressed
- **THEN** a new empty block appears directly below it as the next sibling
- **AND** the new block enters its own editing pass with the caret at its start

#### Scenario: Ctrl+Shift+Down becomes the first nested block
- **GIVEN** an editing pass over a block that already has a child
- **WHEN** Ctrl+Shift+Down is pressed
- **THEN** a new empty block appears as the edited block's first child, above the existing one
- **AND** the new block enters its own editing pass with the caret at its start

#### Scenario: Ctrl+Shift+Up creates the block above
- **GIVEN** an editing pass over a block
- **WHEN** Ctrl+Shift+Up is pressed
- **THEN** a new empty block appears directly above it as the previous sibling
- **AND** the new block enters its own editing pass with the caret at its start

#### Scenario: A collapsed parent is expanded for the new block
- **GIVEN** an editing pass over a collapsed block that has children
- **WHEN** Ctrl+Shift+Down is pressed
- **THEN** the new first child is visible without a further click — its collapsed ancestors,
  including the edited block, are expanded

#### Scenario: The insertion keys ignore the character layer
- **GIVEN** an editing pass over a block
- **WHEN** a key event arrives whose physical codes are ArrowDown or ArrowUp with Ctrl and
  Shift held, but whose produced characters belong to a non-English layout
- **THEN** the insertion happens exactly as with the English layout

### Requirement: Escape removes an empty childless block and releases focus
With the menu closed, Escape in an editing pass over a block without content SHALL end the pass
and release focus; the block SHALL be removed when it also has no children — the established
reversible empty-leaf settle — and SHALL survive emptied when it still has children. When the
menu is shown, Escape SHALL close only the menu, leaving the pass intact; a block holding
content SHALL NOT change structurally on Escape.

#### Scenario: Escape removes an empty childless block
- **GIVEN** an editing pass over a block whose content projects to nothing and which has no
  children, with the menu closed
- **WHEN** Escape is pressed
- **THEN** the pass ends, focus is released, and the block no longer appears on the page
- **AND** one undo restores the block

#### Scenario: Escape keeps an emptied block that still has children
- **GIVEN** an editing pass over a block whose content projects to nothing but which has child
  blocks, with the menu closed
- **WHEN** Escape is pressed
- **THEN** the pass ends and focus is released
- **AND** the block remains on the page with its children unchanged

#### Scenario: Escape with the open menu closes only the menu
- **GIVEN** an editing pass with the editor menu shown, whether or not the block's content is
  empty
- **WHEN** Escape is pressed
- **THEN** the menu hides while the pass continues and the block is not deleted

#### Scenario: Escape leaves a non-empty block intact
- **GIVEN** an editing pass over a block whose content holds characters, with the menu closed
- **WHEN** Escape is pressed
- **THEN** no structural change happens: the block remains with its content and its position

### Requirement: Nesting keys move the edited block one level
Inside an editing pass Ctrl+Tab SHALL nest the edited block as the last child of its previous
sibling and Ctrl+Shift+Tab SHALL raise it to sit right after its former parent — the outliner's
structural indent and outdent applied to the single edited block, preserving its identity and
descendants; focus SHALL stay on the moved block. Where the operation cannot apply — no
previous sibling, or the parent is a page — the key SHALL change nothing.

#### Scenario: Ctrl+Tab nests the block under its previous sibling
- **GIVEN** an editing pass over block B whose previous sibling is A
- **WHEN** Ctrl+Tab is pressed
- **THEN** B becomes A's last child, keeping its UUID and any descendants
- **AND** the editing pass stays on B

#### Scenario: Ctrl+Shift+Tab raises the block above its former parent
- **GIVEN** an editing pass over block B, a child of block A
- **WHEN** Ctrl+Shift+Tab is pressed
- **THEN** B leaves A and sits directly after A among A's former siblings, keeping its UUID and
  any descendants
- **AND** the editing pass stays on B

#### Scenario: Ctrl+Tab on the first root block changes nothing
- **GIVEN** an editing pass over a block with no previous sibling
- **WHEN** Ctrl+Tab is pressed
- **THEN** the block tree is unchanged and the pass stays on the block

#### Scenario: Ctrl+Shift+Tab on a top-level block changes nothing
- **GIVEN** an editing pass over a block whose parent is the page
- **WHEN** Ctrl+Shift+Tab is pressed
- **THEN** the block tree is unchanged and the pass stays on the block

### Requirement: A click outside the block ends the editing pass
While an editing pass is open, pressing the primary pointer button anywhere inside the
application outside the edited block's wrap SHALL end the pass and return the block to reading
mode through the ordinary commit-loss path, so an uncommitted draft travels the save queue; no
limbo state without a caret SHALL remain. The menu row and its buttons live inside the wrap and
keep the pass. Switching away from the application without a pointer press inside it SHALL NOT
end the pass — the standing application-switch focus contract is untouched.

#### Scenario: A click on empty page space ends the pass
- **GIVEN** an editing pass over a block with content
- **WHEN** the primary pointer button is pressed on a non-focusable area of the page outside the
  block's wrap
- **THEN** the pass ends and the block renders read-only with its content, no longer holding an
  editing surface or a held-focus mirror

#### Scenario: A click outside with the menu shown closes the menu together with the pass
- **GIVEN** an editing pass with the editor menu shown
- **WHEN** the primary pointer button is pressed outside the block's wrap
- **THEN** the menu hides as the pass ends, leaving the block in reading mode

#### Scenario: An uncommitted draft survives the outside click
- **GIVEN** an editing pass over a block where text was typed without committing
- **WHEN** the primary pointer button is pressed on a non-focusable area of the page outside the
  block's wrap
- **THEN** the read-only block shows the typed content — the draft committed through the save
  queue exactly like a commit-loss exit

### Requirement: Pass switches keep block geometry at any nesting depth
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
