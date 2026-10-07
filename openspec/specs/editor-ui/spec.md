## Purpose

Define observable DB-graph editor interactions while keeping the renderer separate from durable graph authority.

## Requirements

### Requirement: Editor sends semantic structural intents
The editor SHALL send insert, delete, split, merge, indent, outdent, and move intentions through the graph-worker command boundary and SHALL NOT access graph storage directly.

#### Scenario: Enter splits a focused block
- **GIVEN** a focused block with the caret within its text
- **WHEN** the user presses Enter
- **THEN** the editor SHALL issue one semantic split intention

### Requirement: Selection and hierarchy are view state
The editor SHALL represent focus, multi-selection, collapse state, and drag/drop destination as renderer-local view state derived from immutable graph snapshots.

#### Scenario: Collapse a selected subtree
- **GIVEN** a selected block with visible descendants
- **WHEN** the user collapses it
- **THEN** its descendants SHALL be hidden without changing graph state

### Requirement: Stale renderer state reloads before display
The editor SHALL request an authoritative reload when its subscribed children resource is stale and SHALL NOT render a speculative child order.

#### Scenario: Stale children resource
- **GIVEN** the mounted children resource is stale
- **WHEN** the editor renders that parent
- **THEN** it SHALL request reload before rendering a new child order

### Requirement: Unknown rich nodes persist opaque
The rich-document codec SHALL preserve unknown/future node kinds opaque across
save and read: an input node whose `type` is not in the known schema SHALL be
retained verbatim by parse and serialize and SHALL NOT be dropped or rejected.
Known core nodes keep strict validation.

#### Scenario: Unknown future container survives a save round-trip
- **GIVEN** a rich document containing a node of an unknown future type
- **WHEN** the document is parsed and serialized
- **THEN** the unknown node SHALL be present verbatim in the output

#### Scenario: Opaque node is an atomic unit
- **GIVEN** an opaque node adjacent to known text
- **WHEN** the document is split or merged
- **THEN** the opaque node SHALL be preserved as a single unit without losing the
  known text or the opaque node

### Requirement: Core rich codec round-trips losslessly
The rich-document codec SHALL round-trip every supported core node kind such that
`parse(serialize(document))` is semantically identical, preserving node identity
and meaning.

#### Scenario: Core corpus round-trips
- **GIVEN** a corpus of core rich documents (paragraph, heading, marks, table,
  columns, details, attachment/image)
- **WHEN** each is parsed then serialized
- **THEN** the result SHALL preserve meaning and node identity

### Requirement: Editor selection is logically addressed
The editor SHALL address focus and selection by block identity and a logical
(plain-text) position and SHALL NOT use a DOM index as the restoration key.

#### Scenario: Focus restores by block ID after move
- **GIVEN** a focused block with a logical caret position
- **WHEN** the block is moved and focus is restored
- **THEN** focus SHALL target the same block identity at the logical position
