## Purpose

Define observable DB-graph editor interactions while keeping the renderer separate from durable graph authority.

## Requirements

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

### Requirement: Local editor persists actual text and structure
The local-hosted editor SHALL edit UUID-addressed pages and blocks through semantic commands and reload
committed content from filesystem SQLite after restarting the host. Draft text SHALL remain distinct from
authoritative snapshots. The keyboard contract follows the `TESSERA-RICH-BLOCK-KEYBOARD` deviation: an
unmodified `Enter` edits within the block and never changes the block tree. Intra-block lines are content:
committing, reloading and re-activating a block SHALL NOT invent or drop a line break, and an ordinary
character edit SHALL change persisted content only at the caret.

#### Scenario: Edit and reopen
- **GIVEN** an open page
- **WHEN** a user types block text and saving completes
- **THEN** reloading the page or restarting the host SHALL recover the text and hierarchy

#### Scenario: Keyboard editing
- **GIVEN** a caret in editable block text
- **WHEN** Enter without modifiers is pressed
- **THEN** the editor SHALL add a line inside the same block and SHALL NOT change the stored block tree
- **AND** Ctrl+Enter SHALL commit the block content through one semantic content intention and restore focus to
  the block tree
- **AND** Tab or Shift+Tab over a selected block set SHALL issue the indent or outdent intention that changes
  the stored graph and restores focus
- **AND** Backspace at the start of a block SHALL issue one previous-sibling merge intention that changes the
  stored graph and restores focus
- **AND** ordinary Backspace and Delete within text SHALL edit characters normally

#### Scenario: Interior edit removes exactly one character
- **GIVEN** a committed block whose persisted text has the lines `Hello world` and `again`, activated with
  the caret at offset 6 of the first line, the caret position proven through the DOM selection before the
  edit
- **WHEN** an unmodified `Delete` is pressed at that caret and the block is committed
- **THEN** the persisted content SHALL consist of exactly the lines `Hello orld` and `again` — no extra
  line, no blank-only line and no line break beyond the intended character removal
- **AND** the same property SHALL hold for an unmodified `Backspace` performed at offset 7 of that line and
  for a plain text insertion typed at the interior caret, each persisting exactly the edited text

#### Scenario: Intra-block lines survive a commit round-trip
- **GIVEN** a committed block whose several lines were created by unmodified `Enter` presses
- **WHEN** the same block is re-activated and committed again without any further edit
- **THEN** its persisted content SHALL be byte-for-byte identical to the content before re-activation
- **AND** the stored block document SHALL NOT have gained or lost structural nodes during the round-trip

### Requirement: Local editor provides usable page and tree controls
Users SHALL create, rename, search and navigate pages, select and move blocks, collapse/expand descendants, download page Markdown and undo/redo session edits.

Collapse/expand SHALL remain local interface state and SHALL NOT be written to the authoritative graph or synchronized through graph transactions. This is the explicitly accepted product deviation `TESSERA-LOCAL-COLLAPSE` from DB-Logseq.

#### Scenario: Collapse and expand
- **GIVEN** a block with descendants
- **WHEN** the collapse control is clicked twice
- **THEN** descendants SHALL first hide and then reappear without a graph mutation

#### Scenario: Page navigation
- **GIVEN** two saved pages
- **WHEN** the user selects a page in navigation
- **THEN** its ordered blocks SHALL be displayed and editable

### Requirement: Failed saves remain visible and recoverable
The editor SHALL display pending, saved and failed save states. Stale writes SHALL be rejected before mutation and SHALL retain the draft for explicit retry after authoritative reload.

#### Scenario: Another tab changes the graph
- **GIVEN** a request based on an older revision
- **WHEN** it reaches the worker
- **THEN** no mutation SHALL occur and the editor SHALL reload the snapshot while retaining unsaved text

### Requirement: Editor sends explicit structural intentions
The editor SHALL send insert, delete, split, merge, indent, outdent, and move intentions through the
graph-worker command boundary and SHALL NOT access graph storage directly. Splitting and merging blocks are
explicit structural operations and SHALL NOT be triggered implicitly by an unmodified `Enter`, which adds a
line inside the same block. This keyboard contract is the explicitly accepted product deviation
`TESSERA-RICH-BLOCK-KEYBOARD` from DB-Logseq, whose reference editor maps `Enter` to a block split.

#### Scenario: Plain Enter adds a line instead of splitting
- **GIVEN** a focused block with the caret after `Hello ` and before `world`
- **WHEN** the user presses Enter without modifiers
- **THEN** the block SHALL keep its text on disjoint lines inside the same block
- **AND** no new block SHALL be created
- **AND** no split intention SHALL be issued

#### Scenario: Explicit structural commands shape the tree
- **GIVEN** a page with a selected block
- **WHEN** the user activates the add-block control or the selection-bar nest and raise controls
- **THEN** the editor SHALL issue exactly one corresponding insert, indent or outdent intention through the
  graph-worker command boundary
- **AND** the stored graph SHALL change accordingly while focus and selection are restored
