## ADDED Requirements

### Requirement: Rich table sorting changes complete saved rows
The DB-graph Tessera editor SHALL offer ascending and descending stable sorting of all data rows by one chosen column, including filtered and manually hidden rows. The first top-header row SHALL remain fixed; left-header cells SHALL move with their whole rows. Complete cell subtrees, marks, lists, spans-free dimensions, widths and unrelated document content SHALL be preserved. The control SHALL explicitly state that hidden rows participate. Already sorted input SHALL create no operation.

#### Scenario: RTS201 Stable whole-row sort
- **GIVEN** a rectangular matrix contains duplicate keys and distinct formatted rows
- **WHEN** ascending and descending sorting are applied
- **THEN** equal keys SHALL retain their preceding relative order in both directions; the top header SHALL remain first and left headers SHALL travel with their complete rows

#### Scenario: RTS202 Include hidden records without dropping them
- **GIVEN** some rows are filtered out or manually hidden
- **WHEN** the user sorts the table
- **THEN** all data rows SHALL participate once, no row SHALL disappear from storage and hidden-row settings SHALL follow their rows

#### Scenario: RTS203 Repeat an already satisfied sort
- **GIVEN** the selected ordering already holds
- **WHEN** the same sort is requested
- **THEN** document, selection, graph revision, history and publication count SHALL remain unchanged

### Requirement: Rich table comparison modes are explicit and bounded
Sorting and filters SHALL use semantic plain cell text in document order, with block and hard-break separators, ignoring presentation marks but preserving original content. Text comparison SHALL use explicit ru-RU collation with numeric comparison off and case-insensitive keys; equivalent keys SHALL be stable. Numbers SHALL be complete finite decimal strings with optional sign and dot decimal separator, without grouping, currency or exponent notation. Dates SHALL be valid Gregorian YYYY-MM-DD values. Outer whitespace SHALL be ignored in keys; whitespace-only keys SHALL be empty. Empty sort keys SHALL be last in both directions. Nonempty invalid numeric/date sort keys SHALL reject the entire sort before mutation and identify the first invalid cell. Filter predicates SHALL treat invalid typed cell values as nonmatches; invalid filter operands SHALL reject applying the new filter while retaining the previous view.

#### Scenario: RTS204 Compare rich and empty cells
- **GIVEN** keys occur in paragraphs, headings and lists with marks, whitespace and empty cells
- **WHEN** text sorting runs
- **THEN** semantic text alone SHALL decide order, equivalent keys SHALL be stable and empties SHALL remain last without rewriting content

#### Scenario: RTS205 Reject ambiguous typed sorting
- **GIVEN** a numeric column contains 12, 2 and 1,000 or a date column contains an impossible date
- **WHEN** the matching typed sort is requested
- **THEN** the complete document SHALL stay unchanged with an accessible reason naming the invalid cell

#### Scenario: RTS206 Validate filter operands
- **GIVEN** an existing valid filter is active
- **WHEN** an invalid date or numeric operand is applied
- **THEN** the prior filter and data SHALL remain intact and the input SHALL remain correctable

### Requirement: Rich table sorting retains semantic history and stale recovery
An effective sort SHALL flush preceding pending typing through the existing semantic save queue, use one subsequent content intention and one operationId per committed sort, and publish once at a monotonic revision. Local and saved Undo SHALL reverse only the sort, retaining preceding typing. Sort SHALL NOT manufacture graph entities or change block UUID, hierarchy, graph order, page membership or reference meaning. Failed predecessor saves SHALL prevent the sort; stale sort saves SHALL retain the complete draft without overwriting foreign committed data or automatically rebasing.

#### Scenario: RTS207 Undo before and after acknowledgement
- **GIVEN** typing precedes an effective sort
- **WHEN** the sort is undone locally or after saved acknowledgement
- **THEN** one Undo SHALL restore the prior row order and keep preceding typing without duplicate publication
- **AND** row-permutation validation SHALL preserve the existing full-document acceptance and rejection behavior

#### Scenario: RTS208 Reject stale sorting
- **GIVEN** a predecessor save fails or a foreign writer advances revision
- **WHEN** a sort is requested or its save is rejected
- **THEN** the predecessor failure SHALL prevent applying the sort, or the stale complete draft SHALL stay recoverable without overwriting the foreign commit

#### Scenario: RTS209 Keep graph and reference identity
- **GIVEN** cells contain real references and code-marked reference-like literals
- **WHEN** a sort saves and is undone
- **THEN** only canonical row order and derived text order SHALL change while UUID/tree/page and semantic reference sets remain intact

### Requirement: Rich table filters are local and reversible
Users SHALL apply up to ten AND-combined conditions on chosen columns: text contains/equals, empty/not-empty, number equals/less/greater, and ISO date equals/before/after. Text operands SHALL be case-insensitive NFC normalized, bounded to 1000 characters, with no regex or executable expressions. Top-header rows SHALL be excluded from filtering. Controls SHALL show matched, manually hidden and total data-row counts and active conditions. No matches SHALL produce an accessible empty-result message and a clear-filters action outside the omitted rows. Clearing filters SHALL retain manual hiding and pin settings. Filtering SHALL NOT change canonical data, graph history/revision, references or graph sync traffic.

#### Scenario: RTS210 Combine text numeric and date predicates
- **GIVEN** a rich table has a header and matching, invalid typed and empty data values
- **WHEN** several valid AND conditions are applied
- **THEN** only matching data rows SHALL be displayed, invalid typed values SHALL not match and header/data counts SHALL be correct

#### Scenario: RTS211 Recover from zero results
- **GIVEN** a filter matches no data rows
- **WHEN** the user inspects the table and clears filters
- **THEN** an empty-result message and keyboard-reachable recovery control SHALL be shown and all manually unhidden rows SHALL return without a graph mutation

#### Scenario: RTS212 Reject excessive filter input
- **GIVEN** ten conditions or a 1000-character operand is already present
- **WHEN** an eleventh condition or oversized operand is submitted
- **THEN** the operation SHALL be rejected accessibly before changing the active view

### Requirement: Rich table hiding retains discoverability and recovery
Users SHALL hide and restore individual data rows and columns through labelled controls in reader and editor. The configured top-header row and left-header column SHALL not be hideable; at least one column SHALL remain visible. All data rows SHALL be allowed to be omitted, with an accessible explanation and recovery control. Hidden counts and restore controls SHALL remain outside hidden content. Show all SHALL clear filters and manual hiding while retaining pin choices; reset view SHALL also clear pin choices. These actions SHALL cause no graph command, revision, content history or data deletion.

#### Scenario: RTS213 Hide and restore independently
- **GIVEN** a table has manually hidden rows and columns and active filters
- **WHEN** one row or column is restored
- **THEN** the restored item SHALL still obey active filters and all other hiding settings SHALL remain unchanged

#### Scenario: RTS214 Protect headers and last visible column
- **GIVEN** a matrix has both header bands or only one column remains visible
- **WHEN** hiding a header band or the last visible column is attempted
- **THEN** it SHALL be unavailable with a specific reason and no state or graph change

#### Scenario: RTS215 Recover every omitted item
- **GIVEN** all data rows have been omitted and some columns are hidden
- **WHEN** Show all and then reset view are used
- **THEN** the complete data SHALL reappear, Show all SHALL retain pins and reset view SHALL restore the default unpinned view

### Requirement: Rich table personal preferences are safely scoped
Filters, hiding and pins SHALL be personal device preferences scoped by graph UUID, block UUID and the addressed table, restored across reload and desktop restart only when their canonical-table baseline still matches. They SHALL not be exported or graph-synchronized. Known local edits and exact row/column permutations SHALL preserve or explicitly remap settings; acknowledged local edits SHALL update the preference baseline. Ambiguous external edits, table replacement or address changes SHALL reveal the complete affected table and reset its view with an explanation, rather than attach hidden coordinates to different content. Duplicate-looking tables and different graphs SHALL not share settings. Invalid, unavailable or quota-exhausted local storage SHALL retain usable in-memory controls and never prevent graph editing.

#### Scenario: RTS216 Restore only the matching personal view
- **GIVEN** a saved view belongs to one unchanged table in one graph
- **WHEN** the browser reloads or the desktop host restarts
- **THEN** that table alone SHALL restore its view and other tables, graphs and devices SHALL stay independent

#### Scenario: RTS217 Remap known local changes
- **GIVEN** rows or columns have personal hiding and filter settings
- **WHEN** a local sort, explicit dimension edit or its Undo is accepted
- **THEN** exactly mapped preferences SHALL follow surviving items and newly inserted items SHALL start manually unhidden

#### Scenario: RTS218 Fail open on foreign replacement
- **GIVEN** a preference baseline or table address no longer matches after a foreign change
- **WHEN** the affected table is read or edited
- **THEN** its complete content SHALL be visible, stale preferences SHALL not hide different items and the reset SHALL be announced

#### Scenario: RTS219 Survive broken preference storage
- **GIVEN** storage is corrupt, unavailable or full
- **WHEN** a view is changed or loaded
- **THEN** the table SHALL remain usable with a nonblocking explanation and no graph write

### Requirement: Rich table filtered editing protects hidden content and focus
Reading and editing SHALL apply the same personal view without deleting native document nodes. Navigation SHALL skip omitted cells. While rows or columns are omitted, reaching the last visible cell with Tab SHALL exit to the following paragraph without appending a table row; a missing following paragraph SHALL be created as one undoable document intention under the existing boundary contract; unfiltered complete-grid navigation SHALL retain the stage1 rules. A currently edited row SHALL remain temporarily visible until the user leaves it, with an explanation if it no longer matches; IME SHALL finish without losing composition or moving focus. Explicitly hiding the active row or column SHALL first move focus to an accessible table control without committing or discarding the draft. Cell-range mutation or copying across physically omitted coordinates SHALL be rejected before dispatch with a reveal-first reason. Single visible-cell edits and width changes SHALL retain full-document semantics. Structural actions other than sorting and resizing SHALL require Show all when any item is omitted, with an explanation.

#### Scenario: RTS220 Retain an edited nonmatching row
- **GIVEN** a matching row is actively edited with IME
- **WHEN** its value stops matching the applied filter
- **THEN** composition and the draft SHALL survive, the row SHALL remain visible until the user leaves it and then the view/counts SHALL update

#### Scenario: RTS221 Reject a range crossing hidden cells
- **GIVEN** visible selected endpoints span an omitted physical row or column
- **WHEN** paste, clear, cut or rectangular copy is requested
- **THEN** the operation SHALL fail before dispatch with a reveal-first reason and hidden data, selection and history SHALL stay intact

#### Scenario: RTS222 Reveal before destructive structure
- **GIVEN** a table omits data and a resize or row/column deletion is requested
- **WHEN** the controls are inspected or used
- **THEN** resizing SHALL preserve widths across the full canonical column and deletion SHALL remain unavailable until Show all

#### Scenario: RTS223 Hide the focused cell accessibly
- **GIVEN** the caret is in a row or column chosen for manual hiding
- **WHEN** hide is applied
- **THEN** focus SHALL move to a labelled table control and the draft SHALL remain recoverable without an extra graph save

### Requirement: Rich table header pins remain local and accessible
Users SHALL independently pin the existing top-header row and left-header column in reading and editing. A missing corresponding header SHALL disable pinning with a reason; pinning SHALL not create header semantics. Both axes together SHALL keep one semantic corner with correct row/column scope and opaque stacking backgrounds. Pinned cells SHALL remain within a table-local horizontal/vertical viewport whose height is bounded by the available main pane, with reachable toolbar, room for at least one data row when data rows exist, and visible focus. Pin offsets SHALL follow actual resized widths, hidden columns and zoom, with no duplicated editable content or second focus targets. Pin changes, scrolling and opening controls SHALL cause no graph mutation. When usable table width cannot fit the actual left header plus 24 CSS px for another visible column, the left sticky effect SHALL temporarily suspend with an accessible explanation while its requested preference remains unchanged. With only the left column visible the required width SHALL be that header alone. Top pinning SHALL remain independently effective when height permits, the table viewport SHALL remain stable, and sufficient width SHALL automatically restore left pinning in reader and editor. Responsive viewport flags SHALL remain ephemeral.

#### Scenario: RTS224 Pin each axis and the matrix corner
- **GIVEN** a matrix has both header bands
- **WHEN** top, left and both pin modes are used while scrolling in both directions
- **THEN** only the requested bands SHALL stay visible, the corner SHALL remain readable with correct scopes and data SHALL remain unchanged

#### Scenario: RTS225 Explain absent headers
- **GIVEN** a table has no top or left header semantics
- **WHEN** pin controls are inspected
- **THEN** the corresponding controls SHALL be disabled with reasons and SHALL not manufacture headers

#### Scenario: RTS226 Resize zoom and focus under pins
- **GIVEN** a pinned table has hidden columns and resized widths
- **WHEN** it is read, edited and keyboard-navigated at 360/1280px and zoom 0.5/1/2
- **THEN** offsets SHALL remain aligned, focused cells and controls SHALL remain visible and the main pane SHALL not scroll horizontally
- **AND** insufficient width SHALL suspend only the left sticky effect with an explanation, retain the requested pin choice and restore it automatically when sufficient width returns

### Requirement: Rich table views retain safety and lifecycle limits
Stage2 operations SHALL be enabled only for validated rectangular stage1-authorable tables within 100 rows, 50 columns and 5000 cells and without spans or opaque cell payloads. Unsupported saved tables SHALL remain readable and unchanged, with an unavailable reason. View controls and no-op actions SHALL not cause settlement or empty-table deletion. Page, journal-basic and owned-event surfaces SHALL retain their stage1 behavior and identity. Contextual controls SHALL expose active state, blocked reasons and a live result-count announcement, and all actions SHALL be keyboard reachable with Escape closing only the innermost popup first.

#### Scenario: RTS227 Retain unsupported legacy tables
- **GIVEN** a saved table is ragged, merged, opaque or exceeds authoring bounds
- **WHEN** stage2 controls are inspected or invoked
- **THEN** they SHALL explain unavailability and the original table SHALL remain readable and byte-preserved

#### Scenario: RTS228 Keep empty-table settlement and local view semantics
- **GIVEN** an empty 1x1 table is viewed on a page, journal or event surface
- **WHEN** view controls, Escape and settlement are used
- **THEN** view-only actions SHALL leave graph/history unchanged and the existing empty-table preservation contract SHALL hold

#### Scenario: RTS229 Reach controls without a pointer
- **GIVEN** a keyboard user has an active view and an open filter popup
- **WHEN** the user changes settings, inspects blocked actions and presses Escape
- **THEN** names, states, reasons and result counts SHALL be accessible and only the innermost popup SHALL close
- **AND** non-table journal menu closure SHALL restore the existing frame appearance and preserve editor focus and identity

## MODIFIED Requirements

### Requirement: Rich table keys have explicit ownership
Inside a table, Tab and Shift+Tab SHALL move between cells in row-major order, including when the caret is in an inner list; list indentation SHALL remain available through labelled controls. Tab in the final cell SHALL append one row within the creation limits. Shift+Tab in the first cell SHALL reach a preceding text paragraph in the same block, creating an empty paragraph only if absent. Enter in ordinary cell text SHALL insert a hard break, Enter in a list item SHALL create the next item, and Enter in an empty item SHALL exit that list level within the same cell. Shift+Enter SHALL insert a hard break. A labelled new-paragraph action SHALL create a paragraph inside the cell. Ctrl+Enter SHALL settle without adding content. A labelled action SHALL reach the paragraph after the table without adding a row. Arrow keys SHALL navigate text/cells without graph mutations. Escape SHALL first close the innermost table popup or clear a cell-range selection, then retain the existing block-menu/pass behavior. Composition SHALL not trigger structural commands. Physical Alt-arrow block commands SHALL retain their existing ownership. These cell-specific rules override list Tab ownership only within a table; outside tables existing keys SHALL remain unchanged.

In a personal view that omits rows or columns, table navigation SHALL skip omitted cells and final-visible-cell Tab SHALL exit to the following paragraph without appending a table row, reusing an existing paragraph or creating one undoable paragraph only when absent. With no omitted items the existing rules SHALL remain unchanged.

#### Scenario: RBT09 Navigate from a list through the table
- **GIVEN** the caret is in a list in a table cell
- **WHEN** Tab, Shift+Tab and labelled list-indent controls are used
- **THEN** Tab SHALL navigate cells, indentation SHALL affect only the list and the graph tree SHALL remain unchanged

#### Scenario: RBT10 Edit list lines and commit
- **GIVEN** an ordinary cell paragraph and a list item
- **WHEN** Enter, Shift+Enter, empty-item Enter and Ctrl+Enter are used in their documented contexts
- **THEN** the requested break/item/list exit SHALL occur inside the cell and committing SHALL add no extra content

#### Scenario: RBT11 Reach table boundaries without a trap
- **GIVEN** the caret is in the first or final cell
- **WHEN** first-cell Shift+Tab, final-cell Tab or the after-table action is used
- **THEN** the caret SHALL reach the preceding paragraph, one appended row or the following paragraph respectively

#### Scenario: RBT12 Retain composition and outer keyboard contracts
- **GIVEN** composition, a table popup/range selection, or text outside a table
- **WHEN** Enter, Escape or an existing outer key is received
- **THEN** only its documented context SHALL own the event and no unintended graph structural operation SHALL occur

#### Scenario: RTS233 Navigate visible cells without appending hidden data
- **GIVEN** a table has omitted rows or columns and an existing following paragraph
- **WHEN** Tab or Shift+Tab traverses its visible cells
- **THEN** omitted cells SHALL be skipped and final-visible-cell Tab SHALL reach the following paragraph without a graph edit
- **AND** after Show all the original append-last-row rule SHALL apply again
- **AND** contextual Shift+Tab help SHALL explicitly identify the first cell among visible cells and the paragraph before the table

