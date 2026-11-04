## REMOVED Requirements

### Requirement: Block shortcuts use one physical key prefix
**Reason**: The operator replaces horizontal Alt+Shift gestures with Alt-only, unifying movement and nesting under Alt arrows.
**Migration**: Apply Block movement uses exact physical Alt arrows below after the completed add-block-actions-menu and add-block-reorder-actions deltas. All existing structural/menu semantics remain; only the two nesting shortcut tuples and visible hints change. Former horizontal AltShift aliases are retired.

## ADDED Requirements

### Requirement: Block movement uses exact physical Alt arrows
Alt+physical ArrowDown/ArrowUp/ArrowRight/ArrowLeft without Shift/Ctrl/Meta SHALL invoke moveDown/moveUp/indent/outdent respectively, independently of produced characters/layout. Alt+Shift Down/Up/Home/End/Backspace SHALL retain after/before/first/last/delete. Alt+Shift Right/Left SHALL send no block structural operation. Shift+F10 and Ctrl+physical KeyZ SHALL retain menu and undo. Existing IME/keyCode229, AltGraph, repeat/prevented, extra-modifier and form/dialog guards SHALL remain. Plain arrows SHALL retain caret navigation. Structural actions SHALL reuse the existing semantic flush/command/history/focus path and preserve subtree identity, content, metadata, page, hierarchy and caret, committing once; first-sibling indent and root outdent SHALL remain disabled no-ops.

#### Scenario: UM02 Nest and raise with Alt arrows
- **GIVEN** an edited block with descendants and a previous sibling
- **WHEN** Alt+Right and then Alt+Left are pressed
- **THEN** the same subtree SHALL nest under its previous sibling and return one level up
- **AND** each move SHALL commit once with content, metadata, UUIDs and caret retained, and one undo SHALL reverse one move

#### Scenario: UM03 Exact modifiers and retired aliases
- **WHEN** horizontal arrows arrive with arbitrary produced characters or protected IME/form/modifier contexts
- **THEN** only exact Alt-only physical tuples in valid block context SHALL send indent/outdent
- **AND** retired AltShift horizontal gestures SHALL send no structural operation while the existing vertical commands retain their meanings

### Requirement: Block movement hints show the unified Alt family
The existing ten-command menu SHALL show Вложить в предыдущий соседний блок with Alt+→ and Вывести на уровень выше with Alt+← in keyboard labels and tooltips. The page hint SHALL show Alt+→ / ←. All other menu commands, order, availability and contextual invocation SHALL remain unchanged. Opening or cancelling SHALL commit nothing.

#### Scenario: UM01 Discover updated nesting gestures
- **WHEN** the journal page and its block menu are displayed
- **THEN** menu labels/tooltips and page hints SHALL show the new nesting gestures
- **AND** no obsolete AltShift horizontal hint or graph mutation SHALL result

### Requirement: Block focus navigation distinguishes sibling and full tree traversal
Ctrl+physical PageDown/PageUp SHALL focus the next/previous same-parent sibling without visiting descendants. Ctrl+Shift+physical PageDown/PageUp SHALL focus the next/previous node in full ordered preorder of the explicit page or owned content root, including descendants of collapsed blocks and automatically revealing only the target's necessary ancestors. Reverse traversal SHALL visit the preceding preorder node, including the deepest final descendant of a previous sibling. Boundaries SHALL no-op without wrapping or crossing page/field roots. Focus SHALL target the block UUID at logical offset0, scroll it into view and retain a usable maximized view when active. These four shortcuts SHALL appear in the page hint; the ten structural menu commands SHALL remain unchanged.

Navigation SHALL be independent of produced characters/layout and obey exact Ctrl/Shift tuples, IME/keyCode229/AltGraph/repeat/prevented/extra-modifier and form/menu/dialog isolation. Clean traversal and ancestor reveal SHALL issue no graph transaction or mutate text, hierarchy, metadata or identity. Pending text SHALL pass the existing semantic save/settle boundary before target focus; rejection SHALL retain source focus/input with explicit Retry. The existing edited-empty settle policy SHALL remain. Newer manual focus SHALL supersede a delayed navigation reply; deleted/foreign targets SHALL not be activated.

#### Scenario: BN01 Sibling traversal skips nested branches
- **GIVEN** siblings A and B, with A containing descendants
- **WHEN** Ctrl+PageDown is pressed in A or Ctrl+PageUp in B
- **THEN** focus SHALL move directly to B or A respectively
- **AND** first/last same-parent boundaries SHALL remain on the current block

#### Scenario: BN02 Full traversal reveals collapsed descendants in either direction
- **GIVEN** collapsed nested branches beneath the current content root
- **WHEN** Ctrl+Shift+PageDown or Ctrl+Shift+PageUp selects a hidden preorder neighbor
- **THEN** necessary ancestor branches SHALL expand and that neighbor SHALL receive focus
- **AND** graph facts and revision SHALL remain unchanged for clean content

#### Scenario: BN03 Layout isolation and field confinement
- **WHEN** the four tuples arrive with arbitrary produced characters, in protected forms/IME or at an owned field boundary
- **THEN** only valid exact block-context tuples SHALL navigate
- **AND** focus SHALL never escape that explicit field or page root

#### Scenario: BN04 Save acknowledgement and current user focus govern navigation
- **GIVEN** a dirty source block and a delayed or rejected save
- **WHEN** navigation is requested
- **THEN** source input/focus SHALL remain until save acknowledgement, with Retry after rejection
- **AND** a newer manual focus placement SHALL win over the delayed navigation

#### Scenario: BN05 Empty and tall blocks retain established lifecycle and accessibility
- **WHEN** traversal visits untouched empty blocks, leaves an edited-empty source or targets an offscreen/maximized block
- **THEN** untouched empty content SHALL remain without transactions, edited-empty content SHALL use existing reversible settle semantics, and the target SHALL remain visible and operable
