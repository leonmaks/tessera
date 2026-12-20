## ADDED Requirements

### Requirement: Rich tables are document content within one graph block
The editor SHALL create and edit document tables at a collapsed caret in a top-level paragraph or heading of the active rich block. It SHALL preserve the surrounding styled text in order, provide a trailing editable paragraph, focus the first data cell (or first available cell if no data cell exists) and expose labelled row/column counts with defaults of 3 by 3. It SHALL offer top-header, left-header and matrix templates. Creation SHALL be unavailable with a reason in a section, cell, list, column, opaque node or noncollapsed selection. New tables SHALL contain at least one row and one column. A table action SHALL NOT create graph blocks, change block UUID, page, parent, descendants or graph order.

#### Scenario: RBT01 Insert at the live styled caret
- **GIVEN** a caret between styled text A and B in the active block
- **WHEN** the user inserts a 3 by 3 table from the block editing menu
- **THEN** A, the table and B SHALL remain in that order with surrounding formatting intact and focus in the first data cell
- **AND** the graph block tree SHALL remain unchanged

#### Scenario: RBT02 Reject an unsupported insertion target
- **GIVEN** a section title/body, cell, list, opaque node or noncollapsed selection is the live target
- **WHEN** table insertion is inspected or attempted
- **THEN** it SHALL be unavailable with a reason and SHALL leave content and selection unchanged

### Requirement: Rich table cells support existing document formatting
Ordinary and header cells SHALL support paragraphs, hard breaks, existing inline marks and safe links, H1–H6, bulleted and numbered lists with up to eight nesting levels for newly authored content. Formatting SHALL affect only the selected cell text or current inner paragraph/list item, not adjacent cells. Graph-level list/block commands SHALL NOT be used for cell lists. Existing saved content beyond this editable subset SHALL remain readable and preserved without reinterpretation or an implicit save.

#### Scenario: RBT03 Edit formatted list content in a cell
- **GIVEN** adjacent cells contain distinct text
- **WHEN** the user creates nested bulleted and numbered items, a heading and a safe link in one cell and saves
- **THEN** all supported content SHALL survive reopening in that cell alone with no graph child blocks

#### Scenario: RBT04 Preserve legacy content
- **GIVEN** a table contains a future opaque cell descendant or content outside the editable subset
- **WHEN** the block is opened and another supported cell is edited
- **THEN** the unsupported subtree SHALL remain readable and byte-for-byte preserved
- **AND** actions that cannot preserve it SHALL be unavailable with a reason

### Requirement: Rich table headers independently identify both axes
The first row and first column SHALL independently toggle header semantics, including both together for a matrix. Toggling SHALL preserve content and dimensions, be undoable and never rotate text. Reading and editing SHALL distinguish row and column header relationships accessibly. Adding or moving data rows/columns SHALL retain the configured header band at the first position; header-band moves SHALL be unavailable with a reason.

#### Scenario: RBT05 Change orientation without data loss
- **GIVEN** a table with different content in every cell
- **WHEN** top, left and both header modes are enabled and undone
- **THEN** each mode SHALL retain all cell content and expose the appropriate row and column header relationships

### Requirement: Rich table structural actions are reversible
The editor SHALL offer labelled insert-before/after and delete actions for rows and columns, whole-table deletion and single-step row-up/down and column-left/right movement. Movement SHALL preserve complete cell subtrees and widths associated with moved columns. A boundary move SHALL be unavailable and SHALL create no history or save operation. Deleting the last row or column SHALL remove the table and focus an adjacent editable paragraph. Each structural action SHALL be one undoable intention with an immediately preceding history boundary so earlier typing is retained. Legacy spanning cells SHALL be preserved; structural changes to a table containing spans SHALL be unavailable with a reason in this stage, except whole-table deletion.

#### Scenario: RBT06 Move a whole data row or column
- **GIVEN** a matrix with distinct formatted cells and column widths
- **WHEN** a data row moves up or a data column moves left and the action is undone
- **THEN** complete associated content SHALL move together and one undo SHALL restore its prior order and widths

#### Scenario: RBT07 Delete the final dimension explicitly
- **GIVEN** a table with one remaining row or column
- **WHEN** that final dimension or the whole table is deleted
- **THEN** the table SHALL be removed with a reachable paragraph and one undo SHALL restore it

#### Scenario: RBT08 Protect legacy merged cells
- **GIVEN** a saved table contains a cell spanning rows or columns
- **WHEN** the user opens it and inspects structural actions
- **THEN** the spans SHALL remain intact, text editing SHALL remain available where safe and incompatible actions SHALL explain their unavailability

### Requirement: Rich table keys have explicit ownership
Inside a table, Tab and Shift+Tab SHALL move between cells in row-major order, including when the caret is in an inner list; list indentation SHALL remain available through labelled controls. Tab in the final cell SHALL append one row within the creation limits. Shift+Tab in the first cell SHALL reach a preceding text paragraph in the same block, creating an empty paragraph only if absent. Enter in ordinary cell text SHALL insert a hard break, Enter in a list item SHALL create the next item, and Enter in an empty item SHALL exit that list level within the same cell. Shift+Enter SHALL insert a hard break. A labelled new-paragraph action SHALL create a paragraph inside the cell. Ctrl+Enter SHALL settle without adding content. A labelled action SHALL reach the paragraph after the table without adding a row. Arrow keys SHALL navigate text/cells without graph mutations. Escape SHALL first close the innermost table popup or clear a cell-range selection, then retain the existing block-menu/pass behavior. Composition SHALL not trigger structural commands. Physical Alt-arrow block commands SHALL retain their existing ownership. These cell-specific rules override list Tab ownership only within a table; outside tables existing keys SHALL remain unchanged.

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

### Requirement: Rich table selection and clipboard preserve rectangles
Users SHALL select a rectangular cell range with pointer or Shift+Arrow, copy it as safe HTML and TSV, and clear its contents without deleting rows/columns. Within a table, normal paste SHALL prefer HTML and otherwise interpret a rectangular TSV grid. Explicit plain-text paste SHALL retain literal characters within a single text target both inside and outside tables, without distributing cells or interpreting markup. Outside tables the existing normal HTML/Markdown paste SHALL remain responsible; TSV-only input SHALL create a table only through the labelled paste-as-table action at a supported insertion target. A one-cell TSV paste SHALL insert text normally. A rectangular paste SHALL replace a matching selected rectangle, or fill from the active cell and append missing trailing rows/columns when no range is selected. A mismatched selected rectangle SHALL be rejected with a visible reason. HTML table paste inside a cell SHALL distribute cells rather than create a nested table. Trailing empty cells and rows SHALL be retained; external spreadsheet HTML SHALL not import scripts or event handlers. A paste SHALL be one local undo unit. Unsafe, nonrectangular, unsupported or oversized input SHALL fail before any document change with recoverable input and an explanation. Newly created/pasted tables SHALL be limited to 100 rows, 50 columns and 5000 logical cells, with the existing 1,000,000-character/100-level clipboard bounds retained. Legacy larger schema-valid tables SHALL not be truncated merely by loading.

#### Scenario: RBT13 Paste and copy a spreadsheet rectangle
- **GIVEN** TSV or HTML representing a 2 by 3 rectangle including trailing empty cells
- **WHEN** it is pasted at a supported target, copied and pasted again
- **THEN** dimensions, cell order, supported rich content and empty positions SHALL survive and one undo SHALL reverse each paste

#### Scenario: RBT14 Paste into an existing table
- **GIVEN** a matching selected range or a single active cell near the table edge
- **WHEN** a rectangular clipboard grid is pasted
- **THEN** it SHALL replace the matching range or grow trailing dimensions from the active cell without a nested table

#### Scenario: RBT15 Reject unsafe or incompatible paste atomically
- **GIVEN** a mismatched range, malformed grid, unsafe markup or input exceeding any declared bound
- **WHEN** paste is attempted
- **THEN** unsafe markup SHALL be sanitized where supported and remaining invalid input SHALL be rejected before document mutation with an explanation

#### Scenario: RBT16 Clear a range without deleting the table
- **GIVEN** a selected rectangular cell range
- **WHEN** the labelled clear-content action is used
- **THEN** each selected cell SHALL become an empty paragraph, dimensions and unselected content SHALL remain and one undo SHALL restore the range

#### Scenario: RBT28 Keep explicit plain-text paste literal outside a table
- **GIVEN** clipboard text contains tabs, newlines and Markdown at a top-level text caret
- **WHEN** explicit plain-text paste is used, or the labelled paste-as-table action is separately chosen
- **THEN** explicit plain-text paste SHALL retain literal text and only the separately chosen table action SHALL interpret a valid TSV rectangle

#### Scenario: RBT29 Keep explicit plain-text paste literal inside a table
- **GIVEN** clipboard text contains a rectangular TSV grid and markup at a text caret inside one cell
- **WHEN** explicit plain-text paste is used
- **THEN** the exact literal characters SHALL remain in that cell without a new table or changes to adjacent cells

### Requirement: Rich table layout and focus remain usable in each block surface
Users SHALL resize columns with pointer and a labelled numeric width control. Previewing a resize SHALL remain local; completing a changed width SHALL produce one undoable content intention and cancelling SHALL restore the preceding width. Widths SHALL be positive bounded values accepted by the existing document contract. Wide tables SHALL scroll horizontally inside their wrapper without horizontally scrolling the main pane. Table controls SHALL remain reachable by keyboard at a 360 CSS-pixel viewport and at existing supported zoom levels, in ordinary pages, journal basic blocks and owned event fields. Reading and editing SHALL retain header, list, width and content semantics. Pointer activation SHALL address the clicked cell/inner text or empty position in the same block without relying on a global DOM index. Opening menus, selection and scrolling alone SHALL cause no save/history/revision changes; ending a pass while a resize is active SHALL finish that resize exactly once before settlement.

#### Scenario: RBT17 Resize and cancel
- **GIVEN** a saved table and a column width
- **WHEN** a resize is completed, undone or cancelled
- **THEN** completion SHALL retain the new width once, undo SHALL restore it and cancellation SHALL make no content change

#### Scenario: RBT18 Read edit and navigate a narrow table surface
- **GIVEN** a wide formatted matrix in a page, journal or event field
- **WHEN** it is read and edited at a narrow viewport or supported zoom, and an empty cell is clicked
- **THEN** controls and all cells SHALL remain reachable, the main pane SHALL not scroll horizontally and the caret SHALL enter the clicked cell

### Requirement: Rich table saves retain authority history and references
Each accepted pending table-content batch SHALL use the existing revision-aware semantic save/settle path and publish once with one operationId and monotonic revision. Re-saving the acknowledged document SHALL be a no-op. Structural table actions SHALL flush preceding pending typing, create their own history boundary and serialize subsequent saves so a saved undo reverses that action alone. Unsaved table actions SHALL undo locally. Stale/rejected saves SHALL retain the complete draft without overwriting authoritative foreign content. No automatic stale rebase is introduced. Accepted table structure, text, marks, headers and widths SHALL survive reload and desktop host restart. Reference extraction SHALL retain existing semantic non-code references and exclude code-marked literals throughout cells/lists without manufacturing references across cell boundaries.

#### Scenario: RBT19 Save once and reopen
- **GIVEN** one pending formatted-table change and a subscribed block
- **WHEN** it is saved, repeated unchanged and reopened after reload or desktop restart
- **THEN** one effective transaction/publication SHALL occur and the accepted complete document and block identity SHALL survive

#### Scenario: RBT20 Reject stale table input without losing it
- **GIVEN** a full local table draft based on an older revision
- **WHEN** another writer commits and the local save is rejected
- **THEN** the foreign committed table SHALL remain authoritative and the complete local draft SHALL remain recoverable with the existing reload/retry explanation

#### Scenario: RBT21 Undo structure independently of preceding typing
- **GIVEN** typing followed by table insertion, move, deletion, paste or a completed resize
- **WHEN** the action is undone before acknowledgement or after its saved acknowledgement
- **THEN** the appropriate local/shared undo SHALL reverse that action alone and SHALL retain preceding typing without resurrecting cancelled actions

#### Scenario: RBT22 Retain semantic reference meaning
- **GIVEN** different cells/lists contain genuine page/block references and code-marked reference-looking literals
- **WHEN** the table is saved or moved internally
- **THEN** genuine references alone SHALL be derived with existing semantics and cell boundaries SHALL not join unrelated reference fragments

## MODIFIED Requirements

### Requirement: An editing pass never leaves an empty leaf block behind
Activating a block for editing SHALL open an editing pass over that block, and ending the pass — with the explicit commit key, by activating another block, or by navigating away — SHALL settle its final content through one semantic command whenever an edited pass ends, including content already autosaved. A block with no projected characters and no descendants SHALL be removed unless it contains a validated rich table or is retained by an existing meaningful-metadata exception. A validated rich table SHALL count as structural content even when all its cells contain empty paragraphs; this exception SHALL apply equally to one-cell and multi-cell tables and SHALL NOT depend on textual separator characters. Empty text/list/section placeholders alone SHALL NOT qualify. Explicitly deleting the last table SHALL restore the established empty-leaf behavior. A block with descendants SHALL be kept without orphaning or reparenting them. Untouched blocks SHALL NOT be swept. Failed parsing/projection SHALL never be interpreted as emptiness. Invalid settle payloads SHALL use the visible failed-save channel and retain the draft. Repeated accepted content SHALL coalesce to zero additional graph transactions; empty-leaf removal SHALL remain reversible and isolated.

#### Scenario: Typed and erased block is removed on commit
- **GIVEN** a childless block without a table or meaningful metadata was typed and erased
- **WHEN** its editing pass ends
- **THEN** it SHALL be removed, sibling order/identity SHALL remain and one undo SHALL restore it

#### Scenario: Emptying a block with children keeps the block
- **GIVEN** an edited block has descendants
- **WHEN** all its characters are erased and the pass ends
- **THEN** the block and its children SHALL remain with unchanged parent/order

#### Scenario: Leaving the block by activating another one also settles it
- **GIVEN** an edited childless block without structural table content or meaningful metadata was erased
- **WHEN** another block is activated or navigation leaves the page
- **THEN** empty-leaf settlement SHALL remove it as for explicit commit

#### Scenario: Untouched blocks are not swept
- **GIVEN** empty blocks never activated in this session
- **WHEN** a different block is edited and settled
- **THEN** the untouched blocks SHALL remain

#### Scenario: Autosave inside an open editing pass does not remove the block
- **GIVEN** an erased block still has an open editing pass
- **WHEN** its autosave runs
- **THEN** removal SHALL wait for settlement

#### Scenario: Content that cannot be projected is not treated as empty
- **GIVEN** the final document cannot be parsed or projected
- **WHEN** settlement is attempted
- **THEN** the block SHALL be retained and no removal SHALL replace its content

#### Scenario: A malformed settle is reported like any rejected save
- **GIVEN** a malformed settle payload
- **WHEN** the command is rejected
- **THEN** the visible reason and recoverable draft SHALL remain

#### Scenario: Removed block returns on undo
- **GIVEN** a leaf was removed by empty settlement
- **WHEN** undo is executed once
- **THEN** the same block SHALL return in its preceding position

#### Scenario: RBT23 Keep an empty table after leaving and restarting
- **GIVEN** a childless block contains a valid empty 1 by 1 or multi-cell table without meaningful metadata
- **WHEN** it is settled by commit, activation of another block or navigation and the host restarts
- **THEN** the table and block SHALL survive with their dimensions and without synthetic placeholder text

#### Scenario: RBT24 Restore empty-leaf behavior after explicit table removal
- **GIVEN** the only structural content is an empty table and there are no descendants or meaningful metadata
- **WHEN** the last table is explicitly removed and the pass ends
- **THEN** the empty leaf SHALL be removed reversibly while an empty section alone SHALL retain its existing settlement behavior

### Requirement: Escape removes an empty childless block and releases focus
With no inner table popup/range selection and the block menu closed, Escape in an editing pass without content SHALL end the pass and release focus; a childless block SHALL be removed by reversible empty-leaf settlement unless it contains a validated rich table or an existing meaningful-metadata exception. A block with children SHALL remain. A table SHALL count as content even when its cells have no text. With the block menu shown, Escape SHALL close only that menu and retain the pass. A block with content SHALL NOT change structurally merely from Escape.

#### Scenario: Escape removes an empty childless block
- **GIVEN** an edited block with no content, table, children or meaningful metadata and closed menus
- **WHEN** Escape is pressed
- **THEN** the pass SHALL end, focus SHALL release, the block SHALL be removed and one undo SHALL restore it

#### Scenario: Escape keeps an emptied block that still has children
- **GIVEN** an edited text-empty block has children and closed menus
- **WHEN** Escape is pressed
- **THEN** the pass SHALL end with children and parent/order retained

#### Scenario: Escape with the open menu closes only the menu
- **GIVEN** an open block editing menu
- **WHEN** Escape is pressed
- **THEN** only the menu SHALL close and the block SHALL not be deleted

#### Scenario: Escape leaves a non-empty block intact
- **GIVEN** a block contains text or a validated empty table and no open popup/range/menu
- **WHEN** Escape is pressed
- **THEN** the block SHALL remain without a structural removal
