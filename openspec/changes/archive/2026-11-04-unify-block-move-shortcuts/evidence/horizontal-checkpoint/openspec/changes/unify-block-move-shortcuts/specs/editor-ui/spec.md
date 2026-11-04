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
