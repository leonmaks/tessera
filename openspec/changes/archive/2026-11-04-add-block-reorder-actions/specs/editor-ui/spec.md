## ADDED Requirements

### Requirement: Block menu offers adjacent sibling reorder commands
The existing block menu SHALL additionally show Переместить вниз with Alt+↓ and Переместить вверх with Alt+↑, after creation commands and before nesting commands. The menu SHALL contain ten commands while keeping its established footer/context invocation, keyboard navigation, tooltips and narrow-window reachability. Opening or cancelling SHALL commit no graph mutation.

#### Scenario: BR01 Discover sibling reorder
- **WHEN** the footer or its context menu opens
- **THEN** both reorder actions SHALL show their exact labels and shortcuts
- **AND** the existing eight commands SHALL remain available with their unchanged meanings

### Requirement: Adjacent reorder moves one complete subtree within its siblings
Reorder SHALL move the current block and its entire subtree one same-parent position using an existing semantic block.move after flushing dirty text. UUIDs, rich content, metadata, parent/page, descendant hierarchy, collapsed state and editor/caret SHALL remain. One accepted move SHALL commit once and one shared undo SHALL reverse it. Rejected save/move SHALL retain input and original order with explicit Retry. Missing neighbors SHALL be disabled no-ops, including nested and canonical owned-field roots.

#### Scenario: BR02 Reorder and undo a subtree
- **GIVEN** sibling subtrees A and B
- **WHEN** A is moved down or B is moved up
- **THEN** their order SHALL become B then A with both complete subtrees unchanged
- **AND** one undo SHALL restore their prior order and identity

#### Scenario: BR03 Boundaries retain ownership
- **WHEN** Up targets the first sibling or Down the last sibling
- **THEN** no semantic mutation SHALL be sent and its menu item SHALL be disabled
- **AND** neither action SHALL escape the explicit page or owned content root

#### Scenario: BR05 Rejected reorder preserves input
- **GIVEN** pending rich text and a rejected move
- **WHEN** reorder is requested and subsequently retried
- **THEN** the text SHALL remain recoverable, failed order SHALL stay authoritative and successful Retry SHALL focus the moved block

### Requirement: Reorder shortcuts use exact physical Alt arrows
Alt+physical ArrowDown and Alt+physical ArrowUp without Shift/Ctrl/Meta SHALL invoke Down and Up independently of produced characters/layout. Existing Alt+Shift insertions SHALL retain their meaning. Composing/keyCode229, AltGraph, repeated/prevented events and metadata/form input contexts SHALL not send reorders. Plain arrows SHALL retain caret navigation.

#### Scenario: BR04 Layout independent distinct gestures
- **WHEN** exact Alt ArrowDown or ArrowUp arrives with English, Cyrillic or other produced strings
- **THEN** it SHALL invoke the same corresponding reorder
- **AND** Alt+Shift arrows SHALL create siblings instead while protected form/IME contexts send no reorder
