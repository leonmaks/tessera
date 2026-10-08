# Spec Delta

## ADDED Requirements

### Requirement: Editor rich formatting stays within the persisted document contract
The block editor SHALL be able to produce only those inline marks and node kinds that the canonical
rich-document schema represents. A keyboard shortcut, toolbar control or pasted markup SHALL NOT be
able to leave a block whose content the graph boundary rejects.

#### Scenario: Formatting cannot outrun the schema
- **GIVEN** a focused block with selected text
- **WHEN** the user applies any formatting the editor exposes or triggers any default editor shortcut
- **AND** the block is committed through one semantic content intention
- **THEN** the commit SHALL succeed without a validation rejection
- **AND** the persisted document SHALL contain the intended formatting

### Requirement: A rejected block save is reported with its reason
When the graph boundary rejects a block content commit, the editor SHALL report the rejection as a
distinct failed-save state carrying an actionable reason, and closing the app SHALL NOT fail silently
because of that rejection. The save/cancel/discard close choice remains available unchanged.

#### Scenario: Rejected commit is not a silent refusal to close
- **GIVEN** a block whose pending content the canonical document rejects
- **WHEN** the user closes the desktop window and chooses to save
- **THEN** the app SHALL either close or report why it stayed open
- **AND** the reported state SHALL NOT claim the content was saved
- **AND** retrying the same content SHALL NOT be presented as progress

### Requirement: Opaque rich nodes keep a readable projection
A block document containing a node kind that the canonical schema retains opaque SHALL still project
a non-empty plain-text rendering that includes the text of that node's descendants, so display, search
and text export keep carrying the block's content.

#### Scenario: List content survives the projection
- **GIVEN** a committed block whose document contains a node kind stored opaque
- **WHEN** the block's plain-text projection is derived
- **THEN** the projection SHALL contain the node's descendant text
- **AND** reloading the page SHALL show that content without activating the block for editing

### Requirement: Expanded block stays scrollable and operable
Expanding a block to fill the window SHALL remain renderer-local view state and SHALL keep the whole
block reachable: content taller than the viewport SHALL be scrollable inside the expanded surface, the
controls that end the expanded state SHALL stay within the viewport, and page chrome SHALL NOT become
unreachable behind an overlay that offers no way back.

#### Scenario: Long block expanded remains readable
- **GIVEN** a block whose rendered height exceeds the viewport
- **WHEN** the user expands it to fill the window
- **THEN** the block SHALL provide working vertical scrolling to both its first and last line
- **AND** the control that collapses it SHALL be visible without scrolling the page itself

### Requirement: Page content uses the available window width
The page editing column SHALL occupy the available window width within side margins rather than being
clipped to a fixed narrow maximum, in both the normal and the expanded block presentation.

#### Scenario: Wide window widens the column
- **GIVEN** an application window considerably wider than the previous fixed column limit
- **WHEN** a page is displayed
- **THEN** block text SHALL extend across the available width minus the declared side margins
- **AND** block nesting indentation SHALL remain visible
