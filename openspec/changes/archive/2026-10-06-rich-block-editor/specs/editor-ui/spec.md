## MODIFIED Requirements

### Requirement: Editor sends semantic structural intents
The editor SHALL send insert, delete, split, merge, indent, outdent, and move intentions through the graph-worker command boundary and SHALL NOT access graph storage directly. Splitting and merging blocks are explicit structural operations and SHALL NOT be triggered implicitly by plain Enter (which adds a line inside the same block).

#### Scenario: Enter splits a focused block
- **GIVEN** a focused block with the caret within its text
- **WHEN** the user presses Enter
- **THEN** the editor SHALL issue one semantic split intention

#### Scenario: Plain Enter adds a line instead of splitting
- **GIVEN** a focused block with the caret after `Hello ` and before `world`
- **WHEN** the user presses Enter without modifiers
- **THEN** the block SHALL keep its text on disjoint lines inside the same block
- **AND** no new block SHALL be created

### Requirement: Selection and hierarchy are view state
The editor SHALL represent focus, multi-selection, collapse state, and drag/drop destination as renderer-local view state derived from immutable graph snapshots. Collapsible sections inside a rich document follow their own persisted `open` state and are not part of tree-level collapse.

#### Scenario: Collapse a selected subtree
- **GIVEN** a selected block with visible descendants
- **WHEN** the user collapses it
- **THEN** its descendants SHALL be hidden without changing graph state

#### Scenario: Rich section collapse is persisted
- **GIVEN** a rich block containing a section node
- **WHEN** the section is collapsed
- **THEN** the section's `open` state is captured in the committed rich document
- **AND** tree-level collapse SHALL not be inferred from the section's `open` state

### Requirement: Stale renderer state reloads before display
The editor SHALL request an authoritative reload when its subscribed children resource is stale and SHALL NOT render a speculative child order.

#### Scenario: Stale children resource
- **GIVEN** the mounted children resource is stale
- **WHEN** the editor renders that parent
- **THEN** it SHALL request reload before rendering a new child order