## ADDED Requirements

### Requirement: Journal block chosen height persists independently of editing
Journal-day basic blocks SHALL keep their chosen text viewport height across entering/leaving editing, focus switches, navigation and local reload. Preferences SHALL be graph-scoped local view state, validated without changing graph content or revision.

#### Scenario: Retain height after leaving and returning
- **GIVEN** a block resized to five visible lines
- **WHEN** the user edits it, leaves it, navigates away and returns or reloads
- **THEN** its chosen height SHALL remain unchanged and editing SHALL use that height

#### Scenario: Invalid or unavailable preferences
- **WHEN** saved preferences are malformed or local storage is unavailable
- **THEN** editing SHALL remain usable with valid in-memory defaults and another graph's preferences SHALL not apply

### Requirement: Journal bottom edge remains rounded and operable
All hover corners SHALL have equal radii. The thin gray bottom line SHALL highlight blue on edge hover during reading and editing, with inset rounded ends clear of the corner radii and a vertical-resize cursor.

#### Scenario: Same hover in reading and editing
- **WHEN** the user hovers the bottom edge before and after activating the block
- **THEN** the same inset blue segment and resize cursor SHALL appear

#### Scenario: Double-click restores remembered height
- **GIVEN** a manually chosen height
- **WHEN** the user double-clicks the bottom edge repeatedly
- **THEN** it SHALL alternate between one line and that height without changing the remembered height
- **AND** a full-height block SHALL first collapse to one line

### Requirement: Journal disclosure follows visible text
Journal blocks SHALL have no former right-side fold/fullscreen buttons. A pale native Unit Card right triangle SHALL follow the last visible text fragment only if content is clipped by current height. Its single click SHALL reveal all text at natural height. In full editing a pale left triangle SHALL follow the final text line and restore remembered height. Controls SHALL be excluded from editable content.

#### Scenario: Short and clipped text
- **WHEN** short, wrapped-long and multiline blocks are resized
- **THEN** text that fits SHALL have no extra right control and clipped text SHALL have its triangle at the visible text end

#### Scenario: Full text and return while editing
- **GIVEN** content taller than the main pane and a remembered height
- **WHEN** the right triangle is clicked and the block enters editing
- **THEN** all text SHALL be reachable by main-pane scrolling and a left triangle SHALL follow the final line
- **AND** clicking it SHALL restore remembered height without changing the rich document or losing the editing pass

#### Scenario: Geometry adapts without graph mutations
- **WHEN** content, fonts, available width or zoom changes
- **THEN** overflow and triangle position SHALL be recomputed from layout
- **AND** presentation gestures SHALL not issue graph mutations, replace the active editor or change caret/selection

#### Scenario: Existing hierarchy and other editors
- **WHEN** a journal parent is collapsed or an ordinary page or inline event field is edited
- **THEN** hierarchy identity and existing ordinary/event controls SHALL retain their behavior
