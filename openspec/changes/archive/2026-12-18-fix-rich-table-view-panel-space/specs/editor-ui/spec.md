## REMOVED Requirements

### Requirement: Table view overlays stay attached without changing layout
**Reason**: The explicit user decision of2026-11-15 replaces pane-only placement and unconditional no-reflow with window-level placement and reversible presentation space.
**Migration**: Use Table view overlays use the application viewport; preserve no-reflow assertions when sufficient space already exists and assert exact reversible displacement otherwise. Existing graph and native parity contracts remain unchanged.

### Requirement: Short table settings use accessible alternative placements
**Reason**: The explicit user decision of2026-11-15 replaces automatic side/below/modal fallback with usable settings above a visible table and temporary missing space.
**Migration**: Use Table view settings reserve reversible space above their table; replace only explicitly reviewed conflicting presentation scenarios. No data migration is required.

## ADDED Requirements

### Requirement: Table view panel size remains stable and usable
The table view panel SHALL derive its usable size from its content and visible application window without repeatedly shrinking as a consequence of its previously assigned size. With unchanged content, section, width and viewport, its height SHALL remain stable within1 CSS px for at least150 consecutive animation frames and2500ms after opening. When content requires it and the window can fit the form and table context, the scrollable body SHALL have at least120 CSS px of usable height. A change of section, validation message, condition count or viewport SHALL produce a new stable size. Internal scrolling SHALL expose content exceeding the available height and SHALL NOT replace a usable form with an automatically collapsing one-line body.

#### Scenario: TVH01 Open settings and leave them idle
- **GIVEN** the default sort form of a twenty-row table at1280×900
- **WHEN** the user opens settings and leaves the window and contents unchanged for150 frames and at least2500ms
- **THEN** panel height SHALL remain stable within1 CSS px and its body SHALL remain usable with at least120 CSS px
- **AND** graph revision, history, content and applied personal view SHALL remain unchanged

#### Scenario: TVH05 Edit a long filter form and validation error
- **GIVEN** an open form with ten filter conditions or a validation message
- **WHEN** its natural content height changes and the user reaches Apply by internal scrolling
- **THEN** the form SHALL settle at a stable usable size and retain all draft values and reachable close/apply actions

### Requirement: Table view overlays use the application viewport
The panel SHALL open only on explicit activation above its target table, using the visible client viewport of the application window up to its upper edge. It SHALL be allowed to overlap preceding text, other blocks, application headings and menus, without being vertically clipped to its editor pane or block. Horizontal placement SHALL remain within the target pane's visible horizontal band and the window. When sufficient space exists above the table, opening and closing SHALL leave document layout and scroll offsets unchanged. Otherwise the panel SHALL use only the reversible presentation space defined for its table. The panel SHALL retain a stable usable height during scrolling; a lower table boundary SHALL move or dismiss the panel as a whole rather than shrink its body. Actual target availability SHALL still account for owner-pane visibility, nested clipping and collapse. Full loss of the target or its temporary workspace SHALL close the panel without applying drafts or reopening automatically on return.

#### Scenario: TVP03 Open above a table without reflow when room exists
- **GIVEN** sufficient window space above a table for its complete usable panel and8 CSS px gap
- **WHEN** settings are opened and closed
- **THEN** the panel bottom SHALL align8 CSS px above the table and table/block rectangles and scroll offsets SHALL remain unchanged

#### Scenario: TVP04 Retain usable size while leaving with the table
- **GIVEN** a long table and an open panel
- **WHEN** the table scrolls toward the upper window edge and its bottom approaches the panel
- **THEN** the panel SHALL keep its usable height while moving or closing according to target visibility
- **AND** returning the table into view SHALL NOT reopen the panel automatically

#### Scenario: TVP05 Respect target visibility independently of overlay height bounds
- **GIVEN** a wide table inside a clipped block under application chrome
- **WHEN** nested/horizontal scrolling, resize, zoom or collapse occurs
- **THEN** controls SHALL retain their original target and horizontal window/pane bounds
- **AND** the form SHALL be allowed above the pane and over application chrome while controls of an unavailable collapsed table disappear

#### Scenario: TVH02 Use space above the editor pane
- **GIVEN** enough space exists up to the window top but not within the editor pane above the table
- **WHEN** the user opens settings
- **THEN** the usable panel SHALL occupy that space over preceding blocks or application headings/menus without shifting the table

### Requirement: Table view settings reserve reversible space above their table
If a usable panel cannot fit above its table, the application SHALL temporarily create only the missing presentation space before that table so that the form is above it and table context remains visible below in a normally sized window. It SHALL NOT substitute automatic side/below placement or a modal covering the table for this behavior. When the window can fit them and they are in the current context, table context SHALL include the header and first data row; at least44 CSS px of current table context SHALL be preserved when possible. Opening on an already scrolled long table SHALL retain its current rows and caret rather than compensating offscreen rows or returning to the table start. Space SHALL be owned by the exact table session and removed completely on dismissal, switching targets, target loss, route change, collapse or unmount. Repeated geometry updates SHALL NOT accumulate or oscillate the space. On a physically insufficient window, the usable form followed by its table SHALL be reachable through a temporary vertically scrollable workspace rather than an automatically collapsed one-line form. Preferred block height modes and persisted data SHALL not be changed by that workspace.

#### Scenario: TVP06 Open a short table near the top
- **GIVEN** a short table has insufficient space above it
- **WHEN** settings open
- **THEN** temporary space SHALL place the usable form above the table, even if side space exists
- **AND** the table SHALL remain visible below it when the window can fit both

#### Scenario: TVP07 Use the full window height on a narrow pane
- **GIVEN** a narrow pane and a form taller than the original space above its table
- **WHEN** settings open
- **THEN** missing space SHALL be reserved above the table and overflowing form content SHALL be internally scrollable without horizontal overflow

#### Scenario: TVP08 Keep both parts reachable in a tiny window
- **GIVEN** the window cannot simultaneously fit a usable form and table context
- **WHEN** settings open or a software keyboard reduces the viewport
- **THEN** the form followed by the table SHALL be reachable in a temporary vertical workspace with an available dismissal action
- **AND** the form SHALL NOT progressively collapse or automatically become a modal obscuring the table

#### Scenario: TVH03 Reserve missing space for the first table
- **GIVEN** a table is near the top of the visible window with no room for settings
- **WHEN** the user opens the panel
- **THEN** the table SHALL move down by exactly the missing space and the panel SHALL be usable above it
- **AND** earlier document content SHALL stay at its original layout position and no graph/history mutation SHALL occur

#### Scenario: TVH04 Restore layout after dismissal
- **GIVEN** settings have temporarily shifted a table and the user has not scrolled
- **WHEN** the panel is closed by its close action, Escape or an outside action
- **THEN** all temporary space SHALL disappear and original layout and scroll offsets SHALL restore within1 CSS px
- **AND** reopen/close cycles SHALL not accumulate space

#### Scenario: TVH11 Preserve surface and block-height variants
- **GIVEN** reading or editing on page, journal-basic or owned-event surfaces, including existing fixed/full journal height modes
- **WHEN** settings reserve and release space across supported widths and zoom values
- **THEN** the table SHALL remain accessible and the original preferred block-height mode SHALL restore unchanged

#### Scenario: TVH12 Navigate a reduced viewport without one-line collapse
- **GIVEN** a190 CSS px high viewport or equivalent visible keyboard-area reduction
- **WHEN** the user scrolls the temporary workspace between settings and table
- **THEN** both SHALL remain reachable without changing their data or shrinking the form recursively

## MODIFIED Requirements

### Requirement: Table settings preserve ownership focus and drafts
At most one settings panel SHALL be open in an application pane, bound to its selected table session. Hovering another table SHALL NOT retarget it. Explicit switching SHALL preserve unapplied filter drafts in memory, release the previous table's temporary space and measure the new target without inheriting that space. Escape SHALL close the innermost popup first, then dismiss the panel and release its space without applying drafts or settling the block. Pointer interaction with the panel SHALL not trigger outer block mutation/settlement. Returning SHALL preserve the mapped selection; a new click into a cell SHALL retain that new selection. Lost or ambiguous targets SHALL release controls and temporary space without dispatching against another table. Focus SHALL never remain in an invisible panel. UI-owned scroll adjustments SHALL be reversible; dismissal after manual scrolling SHALL preserve current valid context rather than restoring an obsolete starting offset. IME composition SHALL not be interrupted and deferred focus-moving activation SHALL be cancelled on target loss.

#### Scenario: TVP09 Retain hover and explicit table ownership
- **GIVEN** settings of table A are open and table B is nearby
- **WHEN** the pointer crosses the gap and hovers B
- **THEN** A's form and reserved space SHALL continue to target A
- **AND** only explicit activation of B SHALL switch the form and release A's space

#### Scenario: TVP10 Close and reopen without applying draft filters
- **GIVEN** an unapplied filter draft and existing table selection
- **WHEN** Escape closes an inner popup and then the panel, which is reopened in the same session
- **THEN** the applied view SHALL remain unchanged, the draft SHALL return and space SHALL be released then recalculated without graph/history operations
- **AND** explicit return SHALL restore valid mapped selection while another-cell clicks retain their new caret

#### Scenario: TVP11 Handle focus clipping and target removal
- **GIVEN** an open form with unapplied input
- **WHEN** the owner becomes unavailable or the table is deleted or ambiguously replaced
- **THEN** the panel and temporary space SHALL be removed with safe focus and no stale dispatch
- **AND** a retained draft SHALL not attach to another table session

#### Scenario: TVP12 Retain composition and action errors
- **GIVEN** an active IME composition or invalid filter operand
- **WHEN** settings activation or filter application is attempted respectively
- **THEN** composition SHALL finish before focus moves, or validation SHALL preserve a usable form and its input
- **AND** cell content SHALL remain unchanged by these presentation actions

#### Scenario: TVH06 Clean up on every ownership exit
- **GIVEN** an open shifted table
- **WHEN** route change, unmount, collapse or foreign replacement removes its owning session
- **THEN** its space, observers and handlers SHALL be released and a stale asynchronous callback SHALL not affect a new session

#### Scenario: TVH07 Switch tables and retain pane independence
- **GIVEN** two tables in one pane and another table in a second controller pane
- **WHEN** targets are explicitly switched
- **THEN** only the current target in each pane SHALL retain its own space and independent draft

#### Scenario: TVH08 Dismiss after user scrolling
- **GIVEN** an open form has created space and the user has then scrolled
- **WHEN** it is dismissed or the user clicks another cell
- **THEN** space SHALL be removed while preserving current valid scroll/caret context instead of restoring the session's obsolete starting scroll position

### Requirement: Contextual settings retain recovery and existing table semantics
The panel SHALL expose existing sorting, filtering, visibility, pinning, full/visible copy and recovery actions with labelled sections, active state, disabled reasons and live result counts. Controls SHALL remain available when all data rows are hidden, with recovery outside omitted rows. Unsupported saved tables SHALL retain readable content and unavailable reasons. Opening, section changes, repositioning, temporary space and dismissal SHALL not change graph data, applied preferences, canonical document, cell widths, internal table scroll offsets or pinned viewport dimensions. Temporary presentation space SHALL not appear in serialization, clipboard, Markdown/HTML export or persisted preferences, and SHALL not remount the native editor/table. Persisted sorting SHALL retain the existing atomic complete-row save and Undo contract. This renderer behavior SHALL introduce no legacy file-graph parsing or protocol change.

#### Scenario: TVP13 Recover an entirely omitted table
- **GIVEN** a headerless table whose data rows are hidden or filtered out
- **WHEN** the user opens its local settings and activates Show all
- **THEN** an accessible recovery region SHALL restore omitted data without a graph mutation

#### Scenario: TVP14 Preserve pins and saved operations through the new controls
- **GIVEN** a pinned matrix with hidden columns, resized widths and prior typing
- **WHEN** settings reserve space, change section, sort rows and close, then sort is undone
- **THEN** internal viewport dimensions and pin requests SHALL remain unchanged by presentation and Undo SHALL reverse only sorting
- **AND** stale or pending operations SHALL retain the existing recovery path without duplicate commands

#### Scenario: TVP15 Preserve unsupported content and lifecycle
- **GIVEN** unsupported content or a supported empty1x1 table
- **WHEN** controls open/close or the application restarts
- **THEN** content and applied personal views SHALL retain their existing contracts while open state and temporary space do not persist

#### Scenario: TVH09 Sort and undo with temporary space
- **GIVEN** a shifted pinned table with earlier cell typing
- **WHEN** a whole-row sort is saved and undone
- **THEN** only the sort SHALL undo, previous typing SHALL remain and presentation SHALL not introduce a graph operation or resize the internal viewport

#### Scenario: TVH10 Copy and export without presentation artifacts
- **GIVEN** an open panel with temporary space
- **WHEN** the user copies or exports the full or visible table
- **THEN** only the original supported data SHALL be serialized and all graph/history snapshots SHALL remain unaffected by layout
