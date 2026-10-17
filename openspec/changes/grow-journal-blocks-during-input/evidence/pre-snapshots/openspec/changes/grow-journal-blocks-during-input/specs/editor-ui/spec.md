## ADDED Requirements

### Requirement: Journal blocks grow after local content input
A basic journal block SHALL grow its current visible viewport when local editing produces more rendered content than fits, including Enter/Shift+Enter and automatic line wraps. All newly entered text SHALL fit. Growth SHALL not shrink a larger chosen viewport or replace the editor/caret. The new viewport SHALL persist through edit exit and navigation/reload as presentation only; very tall content SHALL remain fully reachable without an invalid preference.

#### Scenario: Empty initial block receives new lines
- **GIVEN** an empty basic block displayed as one line
- **WHEN** text is typed and Enter or Shift+Enter inserts a line break
- **THEN** the lower edge SHALL grow by the rendered additional line height
- **AND** all content SHALL be visible in the same block with the same UUID

#### Scenario: Long input wraps or is pasted
- **WHEN** local input, paste or rich editing creates more visible lines
- **THEN** the viewport SHALL grow to fit them while preserving the active editor and caret
- **AND** the new height SHALL survive leaving, returning and local reload

### Requirement: Input growth does not override presentation controls
Activation without a document edit, control gestures, duplicate commit callbacks, remote echoes and non-input layout changes SHALL not request growth. Explicit manual height/collapse/full restoration SHALL retain their behavior until another content edit. Growth SHALL not create extra graph mutations or change ordinary/event behavior.

#### Scenario: Collapsed long block is only activated
- **WHEN** an existing clipped block is entered and left without modifying its document
- **THEN** its height SHALL stay unchanged
- **AND** resize/disclosure/double-click controls SHALL keep their existing actions

#### Scenario: Larger chosen height receives a short edit
- **GIVEN** a viewport larger than its content
- **WHEN** a short edit or deletion still fits
- **THEN** the block SHALL keep the larger viewport
- **AND** only the normal semantic content save SHALL affect graph revision
