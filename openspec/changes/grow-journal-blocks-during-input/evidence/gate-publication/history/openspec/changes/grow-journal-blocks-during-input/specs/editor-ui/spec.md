## ADDED Requirements

### Requirement: Journal blocks have automatic and fixed height modes
Basic journal blocks SHALL default to automatic mode: one rendered line while reading and natural full height while editing. Typing, Enter/Shift+Enter, wrapping, paste, composition and deletion SHALL update natural editing height without replacing the editor, caret or UUID. Leaving editing SHALL return automatic blocks to one line. Dragging the lower edge SHALL select fixed mode at chosen height, which SHALL remain fixed in reading and editing including subsequent input.

#### Scenario: Automatic editing and reading
- **GIVEN** a new empty journal block at one line
- **WHEN** the user types, inserts line breaks or wrapped content and leaves editing
- **THEN** all content SHALL fit during editing and reading SHALL return to one line
- **AND** re-entering SHALL reveal full text without a content mutation caused by activation

#### Scenario: Fix height by dragging
- **WHEN** the user drags the lower edge in reading or editing
- **THEN** chosen bounded CSS height SHALL remain fixed across input and editing-pass changes
- **AND** rich content, caret and existing clipping behavior SHALL remain intact

### Requirement: Journal sizing modes retain the last fixed height
Double-click on the lower edge SHALL toggle automatic/fixed and retain last fixed height. Keyboard Enter/Space SHALL perform the same toggle; Up/Down SHALL resize into fixed, Home SHALL select automatic and End SHALL temporarily reveal full text. Full disclosure SHALL retain preference and height, reset on edit exit/navigation and allow restoration within editing. Graph-scoped renderer preferences SHALL migrate validated v1 line to automatic and preview/full to fixed, survive reload and fail safely on bad/unavailable storage.

#### Scenario: Toggle in reading and editing
- **GIVEN** a block fixed at chosen height
- **WHEN** the edge is double-clicked twice in reading or editing
- **THEN** it SHALL first use automatic behavior and then restore exactly chosen fixed height
- **AND** toggling SHALL not change graph revision, UUID or rich document

#### Scenario: Temporary full disclosure preserves preference
- **GIVEN** fixed content clipped at chosen height
- **WHEN** its text-end triangle reveals all content and the user returns from full editing
- **THEN** chosen fixed height SHALL be restored with the same editor and caret
- **AND** ending the editing pass SHALL restore preferred mode even if full reveal was active

#### Scenario: Reload and legacy preferences
- **WHEN** a block is reopened or valid v1 preferences are read
- **THEN** preferred mode and remembered height SHALL be restored with graph isolation
- **AND** malformed or unavailable preferences SHALL leave editing usable

### Requirement: Fixed journal height has a short neutral stroke
A fixed block SHALL display a centered24px by3px neutral stroke on the existing thin full-width bottom underline in reading/editing, including temporary full reveal. Automatic SHALL have no stroke. The edge accessible description SHALL identify the mode. The stroke SHALL add no control/focus stop and SHALL follow delayed blue hover/immediate resize and keyboard feedback. Square corners, upper brush, guides and native triangles SHALL remain unchanged.

#### Scenario: Fixed state remains recognizable
- **WHEN** the user fixes height, changes focus, reveals full content or reloads
- **THEN** the stroke SHALL remain visible while preferred mode is fixed
- **AND** automatic SHALL remove it without changing the ordinary underline

#### Scenario: Other editors and graph state remain unchanged
- **WHEN** journal sizing controls operate or ordinary/event content is edited
- **THEN** sizing gestures SHALL create no graph command and ordinary/event behavior SHALL retain its contract
- **AND** tall automatic content SHALL scroll the main pane without document horizontal overflow
