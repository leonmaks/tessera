## ADDED Requirements

### Requirement: Table view controls have a contextual table trigger
Rich-table view controls SHALL be invoked by an accessible button beside their own table in reading and editing on page, journal-basic and owned-event surfaces. Hover, selection/caret within the table, or focus within its controls SHALL reveal the button without opening the form or changing selection/content. Touch and keyboard SHALL have an explicit reachable invocation. The button SHALL align to the visible left table edge, prefer placement8 CSS px above it and remain bounded by the pane and table while scrolling. Active omitted-data indicators and zero-result recovery SHALL remain discoverable without hover.

#### Scenario: TVP01 Reveal without changing the editor
- **GIVEN** a table follows several paragraphs in an edited block
- **WHEN** the user hovers it or puts the caret in any cell
- **THEN** its labelled button SHALL appear beside that table and its settings SHALL stay closed
- **AND** hover SHALL not move selection, scroll, graph revision or history

#### Scenario: TVP02 Reach controls without a mouse
- **GIVEN** a visible table on a touch device or a keyboard caret in that table
- **WHEN** the user taps its button or invokes the named current-table action from the existing keyboard toolbar
- **THEN** its settings SHALL open with accessible focus and existing cell Tab navigation SHALL remain unchanged

### Requirement: Table view overlays stay attached without changing layout
The standard panel SHALL open only on explicit activation, above the table when space permits, otherwise at the visible pane's upper edge. Its bottom SHALL not extend below the table host bottom; this lower boundary SHALL take precedence over remaining pinned at the viewport top. It SHALL be clipped to its own visible pane and leave document layout, table viewport size, surrounding blocks and scroll offsets unchanged on opening/closing. The visible pane SHALL account for sticky application headers, nested clipping, zoom and the visual viewport. Horizontal table scrolling SHALL not lose the trigger or overflow the pane. Full loss of table visibility SHALL close the panel without applying drafts or reopening automatically on return.

#### Scenario: TVP03 Open above a table without reflow
- **GIVEN** enough visible space above a table for its panel and8 CSS px gap
- **WHEN** settings are opened and closed
- **THEN** the panel bottom SHALL align8 CSS px above the table top and document/table rectangles and scroll offsets SHALL remain unchanged

#### Scenario: TVP04 Stick then leave with the table
- **GIVEN** a long table and an open standard overlay
- **WHEN** the table scrolls upward past the pane top and then its bottom approaches the panel
- **THEN** the panel SHALL first stay at the pane top inset and then move upward with the table bottom, clipped by the pane
- **AND** complete table disappearance SHALL close the panel and later scrolling back SHALL not reopen it

#### Scenario: TVP05 Respect nested and horizontal viewports
- **GIVEN** a wide table inside a clipped block beneath a sticky header
- **WHEN** outer and table-local scrolling, resizing or zoom changes occur
- **THEN** the button and panel SHALL remain associated with the visible table host, within their application pane, and outside the application header
- **AND** scrolling inside a table SHALL not confuse the canonical content bottom with the visible host bottom

### Requirement: Short table settings use accessible alternative placements
When standard overlay would obscure the short table's header and first data row, settings SHALL prefer full placement above, then free space to the right or left, then the larger free area above or below with internal scrolling. Alternative placements SHALL not overlap the visible short table and SHALL be allowed to extend below its bottom. If neither free area can support usable controls, an explicitly labelled separate settings mode SHALL occupy only its application pane, keep a reachable return action and restore prior table context on return. Placement SHALL not automatically push the table or add document spacing. A valid selected side SHALL remain stable during scrolling; it SHALL change only when constraints cease to hold or on a new opening.

#### Scenario: TVP06 Use side space for a short table
- **GIVEN** a short table with insufficient room above and enough room to its right
- **WHEN** settings open
- **THEN** the panel SHALL appear to the right without covering any visible cells or changing layout
- **AND** its bottom MAY extend below the table while staying in the pane

#### Scenario: TVP07 Use free vertical space on a narrow pane
- **GIVEN** no side can fit the panel and free space above or below is at least160 CSS px
- **WHEN** short-table settings open and their contents exceed available height
- **THEN** the larger free area SHALL contain the panel with internal scrolling and reachable close/apply controls, leaving the table uncovered

#### Scenario: TVP08 Enter a separate settings mode when space is insufficient
- **GIVEN** the visual viewport cannot fit a usable panel beside or above/below a short table
- **WHEN** settings open or a software keyboard removes the remaining space
- **THEN** a labelled settings dialog confined to the current pane SHALL provide reachable fields and return action, with background interaction disabled in that pane
- **AND** returning SHALL restore the table context without changing document layout, data or preferred block height

### Requirement: Table settings preserve ownership focus and drafts
At most one settings panel SHALL be open in an application pane, bound to its selected table for the opening session. Hovering another table SHALL NOT retarget it. Explicit switching SHALL preserve unapplied filter drafts in memory for the original table session. Escape SHALL close the innermost popup first, then the panel without applying drafts or settling the block. Pointer interaction with the panel SHALL not trigger outer block mutation/settlement. Returning to the table SHALL preserve its mapped selection; a new click into a cell SHALL retain that new selection. Unavailable targets or ambiguous replacement SHALL close controls without dispatching against a different table. Focus SHALL never remain in an invisible clipped panel; dismissal SHALL preserve drafts and move focus to a visible trigger or stable host without automatic scrolling. IME composition SHALL not be interrupted by hover or control activation; focus-moving activation SHALL wait until composition ends.

#### Scenario: TVP09 Retain hover and explicit table ownership
- **GIVEN** settings of table A are open and table B is nearby
- **WHEN** the pointer crosses the gap to the panel and then hovers B
- **THEN** A's form SHALL remain usable and target A
- **AND** only explicit activation of B's button SHALL switch the one open form to B

#### Scenario: TVP10 Close and reopen without applying draft filters
- **GIVEN** an unapplied filter draft and an existing table selection
- **WHEN** Escape closes an inner popup and then the form, which is reopened in the same table session
- **THEN** the applied view SHALL remain unchanged, the draft SHALL return and no graph/history operation SHALL occur
- **AND** explicit return SHALL restore the valid table selection while clicking another cell SHALL respect the new click

#### Scenario: TVP11 Handle focus clipping and target removal
- **GIVEN** focus in an open table form with unapplied input
- **WHEN** scrolling clips the focused control, or the table is deleted or ambiguously replaced
- **THEN** the panel SHALL close with safe visible focus and without automatic scrolling or unintended dispatch
- **AND** a scroll-only dismissal SHALL retain the draft, while a lost table session SHALL not attach that draft to another table

#### Scenario: TVP12 Retain composition and action errors
- **GIVEN** an active IME composition or invalid filter operand
- **WHEN** settings activation or filter application is attempted respectively
- **THEN** composition SHALL finish before focus-moving activation, or validation SHALL preserve the form/input and announce the error
- **AND** neither path SHALL discard cell content or apply invalid data

### Requirement: Contextual settings retain recovery and existing table semantics
The panel SHALL expose existing sorting, filtering, visibility, pinning, full/visible copy and recovery actions with labelled sections, active state, disabled reasons and live result counts. Controls SHALL stay available when all data rows are hidden; the empty-result recovery region SHALL be outside omitted rows. Unsupported saved tables SHALL retain readable content and unavailable reasons. Opening, changing panel section, repositioning and dismissing SHALL not change graph data, personal applied view or pinned-table viewport geometry. Persisted sorting SHALL retain its existing atomic complete-row save and Undo contract. This renderer behavior SHALL not introduce legacy file-graph parsing, export or protocol changes.

#### Scenario: TVP13 Recover an entirely omitted table
- **GIVEN** a headerless table whose rows are all hidden or filtered out
- **WHEN** the user locates its local status and activates Show all
- **THEN** an accessible table-local trigger/recovery region SHALL remain present and all omitted data SHALL be recoverable without a graph mutation

#### Scenario: TVP14 Preserve pins and saved operations through the new controls
- **GIVEN** a pinned matrix with hidden columns, resized widths and prior cell typing
- **WHEN** the panel opens, changes section, applies a sort and closes, then sort is undone
- **THEN** opening/section changes SHALL not resize the table viewport or alter pin requests, and Undo SHALL reverse only the sort while retaining prior typing
- **AND** stale or pending operations SHALL use the existing recovery path without duplicate commands

#### Scenario: TVP15 Preserve unsupported content and lifecycle
- **GIVEN** an unsupported legacy table or empty supported1x1 table on any supported surface
- **WHEN** settings are inspected, dismissed and the block is reopened or the desktop restarts
- **THEN** unsupported content SHALL stay unchanged with a reason, empty tables SHALL survive, applied personal views SHALL restore under existing identity rules and open-panel state SHALL not persist
