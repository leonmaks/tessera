## REMOVED Requirements

### Requirement: Neighbor blocks are created from the editing pass keyboard
**Reason**: The operator explicitly replaced Ctrl+Shift arrows and the old first-child policy with the unified Alt+Shift prefix and same-level sibling creation.
**Migration**: Use the new Block menu commands preserve authority and context and Block shortcuts use one physical key prefix requirements: Alt+Shift+Down inserts after the whole subtree; Alt+Shift+Up inserts before the block. Former product fixtures are updated with equivalent identity, caret and collapse assertions.

### Requirement: Nesting keys move the edited block one level
**Reason**: The operator explicitly replaced Ctrl+Tab/Ctrl+Shift+Tab with Alt+Shift+Right/Left for one common block-action prefix.
**Migration**: Use Block menu commands preserve authority and context and Block shortcuts use one physical key prefix. Existing indent/outdent semantic commands and boundary no-ops remain unchanged.

## ADDED Requirements

### Requirement: Block footer exposes a complete actions menu
The renderer SHALL show an ellipsis button immediately before Created in the basic block footer, aligned to the right. Click, right-click anywhere on the footer outside an open form, and Shift+F10 in block context SHALL open the same accessible menu. It SHALL contain after, before, first, last, indent, outdent, delete and undo with Russian labels and exact shortcuts. Opening or cancelling SHALL not mutate graph state or discard text. Text context menus SHALL remain native.

#### Scenario: BA01 Footer action discovery
- **WHEN** a journal block is read or edited at any nesting depth
- **THEN** its footer SHALL show the ellipsis before Created with the Shift+F10 tooltip
- **AND** its menu SHALL show all eight actions with their keyboard labels

#### Scenario: BA02 Equivalent menu invocation
- **WHEN** the ellipsis, footer right-click or Shift+F10 is used
- **THEN** the same block menu SHALL open without a graph transaction
- **AND** Escape SHALL close only the menu and restore editor/control focus

### Requirement: Block menu commands preserve authority and context
Actions SHALL flush pending rich text and use existing semantic worker commands. First and last SHALL use the current page root or owned field content root. After and before SHALL insert siblings without splitting content. Indent/outdent SHALL preserve UUIDs and descendants; unavailable actions SHALL be disabled no-ops. Delete SHALL operate on that block's subtree with explicit count confirmation for descendants and shared semantic undo. Failed saves/actions SHALL retain drafts and show retryable errors.

#### Scenario: BA03 After a parent with children
- **GIVEN** a parent with an existing collapsed subtree
- **WHEN** After is invoked
- **THEN** a new empty note SHALL be its next sibling after the entire subtree with focused caret0
- **AND** the existing subtree and collapse preference SHALL be unchanged

#### Scenario: BA04 Page and field endpoints
- **WHEN** First or Last is invoked from a nested block
- **THEN** the new note SHALL appear first or last under the explicit content root
- **AND** it SHALL not escape an owned event field or mutate protected metadata containers

#### Scenario: BA05 Structural moves and boundaries
- **WHEN** Indent or Outdent is invoked by menu or key
- **THEN** the existing worker intention SHALL preserve moved UUIDs, text, metadata, descendants and caret
- **AND** a missing previous sibling or root-level outdent SHALL be a disabled no-op

#### Scenario: BA06 Reversible subtree deletion
- **GIVEN** a block with descendants
- **WHEN** Delete is requested
- **THEN** confirmation SHALL state the affected count and Cancel SHALL preserve the subtree
- **AND** confirmation SHALL dispatch one block.delete and one undo SHALL restore the same UUIDs and content

### Requirement: Block shortcuts use one physical key prefix
Alt+Shift+ArrowDown/ArrowUp/Home/End/ArrowRight/ArrowLeft/Backspace SHALL map to after/before/first/last/indent/outdent/delete respectively; Shift+F10 SHALL open the menu and Ctrl+KeyZ SHALL undo. The resolver SHALL use physical code independent of produced key strings. IME, AltGraph, extra modifiers, form dialogs/inputs and repeat SHALL not trigger structural commands. Superseded Ctrl+Shift arrows/Ctrl+Tab combinations SHALL no longer issue these block operations. Plain Enter and Ctrl+Enter SHALL retain text editing and commit meanings.

#### Scenario: BA07 Layout-independent commands
- **WHEN** the same physical code/modifier tuple arrives with English, Cyrillic or arbitrary produced characters
- **THEN** it SHALL invoke the same single block action
- **AND** Ctrl+physical KeyZ SHALL undo under Cyrillic just as under English

#### Scenario: BA08 Editing and forms remain isolated
- **WHEN** keys are pressed during IME, repeated, with extra modifiers or inside a metadata form
- **THEN** no block structural command SHALL be sent
- **AND** ordinary text editing, metadata drafts and the formatting menu SHALL remain intact

### Requirement: Block menu stays reachable with keyboard and narrow layouts
The menu SHALL support enabled-item arrow navigation, Home/End, Enter/Space and Escape, dismiss on outside click or Tab without trapping focus, remain within the zoom-adjusted viewport when scrolling/resizing, and close competing block menus. Semantic command errors SHALL stay visible for retry.

#### Scenario: BA09 Reachable contextual menu
- **WHEN** a menu opens near the viewport edge at320px or desktop zoom
- **THEN** all commands SHALL remain reachable
- **AND** switching the active block menu SHALL close the previous one without a graph mutation
