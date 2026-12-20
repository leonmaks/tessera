@rich-tables-stage-1
Feature: Document tables within one rich graph block
  Tables remain content of one authoritative graph block.

  @RBT01
  Scenario: RBT01 Insert at the live styled caret
    Given RBT: a caret between styled text A and B in the active block
    When RBT: the user inserts a 3 by 3 table from the block editing menu
    Then RBT: A, the table and B SHALL remain in that order with surrounding formatting intact and focus in the first data cell
    And RBT: the graph block tree SHALL remain unchanged

  @RBT02
  Scenario: RBT02 Reject an unsupported insertion target
    Given RBT: a section title/body, cell, list, opaque node or noncollapsed selection is the live target
    When RBT: table insertion is inspected or attempted
    Then RBT: it SHALL be unavailable with a reason and SHALL leave content and selection unchanged

  @RBT03
  Scenario: RBT03 Edit formatted list content in a cell
    Given RBT: adjacent cells contain distinct text
    When RBT: the user creates nested bulleted and numbered items, a heading and a safe link in one cell and saves
    Then RBT: all supported content SHALL survive reopening in that cell alone with no graph child blocks

  @RBT04
  Scenario: RBT04 Preserve legacy content
    Given RBT: a table contains a future opaque cell descendant or content outside the editable subset
    When RBT: the block is opened and another supported cell is edited
    Then RBT: the unsupported subtree SHALL remain readable and byte-for-byte preserved
    And RBT: actions that cannot preserve it SHALL be unavailable with a reason

  @RBT05
  Scenario: RBT05 Change orientation without data loss
    Given RBT: a table with different content in every cell
    When RBT: top, left and both header modes are enabled and undone
    Then RBT: each mode SHALL retain all cell content and expose the appropriate row and column header relationships

  @RBT06
  Scenario: RBT06 Move a whole data row or column
    Given RBT: a matrix with distinct formatted cells and column widths
    When RBT: a data row moves up or a data column moves left and the action is undone
    Then RBT: complete associated content SHALL move together and one undo SHALL restore its prior order and widths

  @RBT07
  Scenario: RBT07 Delete the final dimension explicitly
    Given RBT: a table with one remaining row or column
    When RBT: that final dimension or the whole table is deleted
    Then RBT: the table SHALL be removed with a reachable paragraph and one undo SHALL restore it

  @RBT08
  Scenario: RBT08 Protect legacy merged cells
    Given RBT: a saved table contains a cell spanning rows or columns
    When RBT: the user opens it and inspects structural actions
    Then RBT: the spans SHALL remain intact, text editing SHALL remain available where safe and incompatible actions SHALL explain their unavailability

  @RBT09
  Scenario: RBT09 Navigate from a list through the table
    Given RBT: the caret is in a list in a table cell
    When RBT: Tab, Shift+Tab and labelled list-indent controls are used
    Then RBT: Tab SHALL navigate cells, indentation SHALL affect only the list and the graph tree SHALL remain unchanged

  @RBT10
  Scenario: RBT10 Edit list lines and commit
    Given RBT: an ordinary cell paragraph and a list item
    When RBT: Enter, Shift+Enter, empty-item Enter and Ctrl+Enter are used in their documented contexts
    Then RBT: the requested break/item/list exit SHALL occur inside the cell and committing SHALL add no extra content

  @RBT11
  Scenario: RBT11 Reach table boundaries without a trap
    Given RBT: the caret is in the first or final cell
    When RBT: first-cell Shift+Tab, final-cell Tab or the after-table action is used
    Then RBT: the caret SHALL reach the preceding paragraph, one appended row or the following paragraph respectively

  @RBT12
  Scenario: RBT12 Retain composition and outer keyboard contracts
    Given RBT: composition, a table popup/range selection, or text outside a table
    When RBT: Enter, Escape or an existing outer key is received
    Then RBT: only its documented context SHALL own the event and no unintended graph structural operation SHALL occur

  @RBT13
  Scenario: RBT13 Paste and copy a spreadsheet rectangle
    Given RBT: TSV or HTML representing a 2 by 3 rectangle including trailing empty cells
    When RBT: it is pasted at a supported target, copied and pasted again
    Then RBT: dimensions, cell order, supported rich content and empty positions SHALL survive and one undo SHALL reverse each paste

  @RBT14
  Scenario: RBT14 Paste into an existing table
    Given RBT: a matching selected range or a single active cell near the table edge
    When RBT: a rectangular clipboard grid is pasted
    Then RBT: it SHALL replace the matching range or grow trailing dimensions from the active cell without a nested table

  @RBT15
  Scenario: RBT15 Reject unsafe or incompatible paste atomically
    Given RBT: a mismatched range, malformed grid, unsafe markup or input exceeding any declared bound
    When RBT: paste is attempted
    Then RBT: unsafe markup SHALL be sanitized where supported and remaining invalid input SHALL be rejected before document mutation with an explanation

  @RBT16
  Scenario: RBT16 Clear a range without deleting the table
    Given RBT: a selected rectangular cell range
    When RBT: the labelled clear-content action is used
    Then RBT: each selected cell SHALL become an empty paragraph, dimensions and unselected content SHALL remain and one undo SHALL restore the range

  @RBT28
  Scenario: RBT28 Keep explicit plain-text paste literal outside a table
    Given RBT: clipboard text contains tabs, newlines and Markdown at a top-level text caret
    When RBT: explicit plain-text paste is used, or the labelled paste-as-table action is separately chosen
    Then RBT: explicit plain-text paste SHALL retain literal text and only the separately chosen table action SHALL interpret a valid TSV rectangle

  @RBT29
  Scenario: RBT29 Keep explicit plain-text paste literal inside a table
    Given RBT: clipboard text contains a rectangular TSV grid and markup at a text caret inside one cell
    When RBT: explicit plain-text paste is used
    Then RBT: the exact literal characters SHALL remain in that cell without a new table or changes to adjacent cells

  @RBT17
  Scenario: RBT17 Resize and cancel
    Given RBT: a saved table and a column width
    When RBT: a resize is completed, undone or cancelled
    Then RBT: completion SHALL retain the new width once, undo SHALL restore it and cancellation SHALL make no content change

  @RBT18
  Scenario: RBT18 Read edit and navigate a narrow table surface
    Given RBT: a wide formatted matrix in a page, journal or event field
    When RBT: it is read and edited at a narrow viewport or supported zoom, and an empty cell is clicked
    Then RBT: controls and all cells SHALL remain reachable, the main pane SHALL not scroll horizontally and the caret SHALL enter the clicked cell

  @RBT19
  Scenario: RBT19 Save once and reopen
    Given RBT: one pending formatted-table change and a subscribed block
    When RBT: it is saved, repeated unchanged and reopened after reload or desktop restart
    Then RBT: one effective transaction/publication SHALL occur and the accepted complete document and block identity SHALL survive

  @RBT20
  Scenario: RBT20 Reject stale table input without losing it
    Given RBT: a full local table draft based on an older revision
    When RBT: another writer commits and the local save is rejected
    Then RBT: the foreign committed table SHALL remain authoritative and the complete local draft SHALL remain recoverable with the existing reload/retry explanation

  @RBT21
  Scenario: RBT21 Undo structure independently of preceding typing
    Given RBT: typing followed by table insertion, move, deletion, paste or a completed resize
    When RBT: the action is undone before acknowledgement or after its saved acknowledgement
    Then RBT: the appropriate local/shared undo SHALL reverse that action alone and SHALL retain preceding typing without resurrecting cancelled actions

  @RBT22
  Scenario: RBT22 Retain semantic reference meaning
    Given RBT: different cells/lists contain genuine page/block references and code-marked reference-looking literals
    When RBT: the table is saved or moved internally
    Then RBT: genuine references alone SHALL be derived with existing semantics and cell boundaries SHALL not join unrelated reference fragments

  @settlement-regression
  Scenario: Typed and erased block is removed on commit
    Given RBT: a childless block without a table or meaningful metadata was typed and erased
    When RBT: its editing pass ends
    Then RBT: it SHALL be removed, sibling order/identity SHALL remain and one undo SHALL restore it

  @settlement-regression
  Scenario: Emptying a block with children keeps the block
    Given RBT: an edited block has descendants
    When RBT: all its characters are erased and the pass ends
    Then RBT: the block and its children SHALL remain with unchanged parent/order

  @settlement-regression
  Scenario: Leaving the block by activating another one also settles it
    Given RBT: an edited childless block without structural table content or meaningful metadata was erased
    When RBT: another block is activated or navigation leaves the page
    Then RBT: empty-leaf settlement SHALL remove it as for explicit commit

  @settlement-regression
  Scenario: Untouched blocks are not swept
    Given RBT: empty blocks never activated in this session
    When RBT: a different block is edited and settled
    Then RBT: the untouched blocks SHALL remain

  @settlement-regression
  Scenario: Autosave inside an open editing pass does not remove the block
    Given RBT: an erased block still has an open editing pass
    When RBT: its autosave runs
    Then RBT: removal SHALL wait for settlement

  @settlement-regression
  Scenario: Content that cannot be projected is not treated as empty
    Given RBT: the final document cannot be parsed or projected
    When RBT: settlement is attempted
    Then RBT: the block SHALL be retained and no removal SHALL replace its content

  @settlement-regression
  Scenario: A malformed settle is reported like any rejected save
    Given RBT: a malformed settle payload
    When RBT: the command is rejected
    Then RBT: the visible reason and recoverable draft SHALL remain

  @settlement-regression
  Scenario: Removed block returns on undo
    Given RBT: a leaf was removed by empty settlement
    When RBT: undo is executed once
    Then RBT: the same block SHALL return in its preceding position

  @RBT23
  Scenario: RBT23 Keep an empty table after leaving and restarting
    Given RBT: a childless block contains a valid empty 1 by 1 or multi-cell table without meaningful metadata
    When RBT: it is settled by commit, activation of another block or navigation and the host restarts
    Then RBT: the table and block SHALL survive with their dimensions and without synthetic placeholder text

  @RBT24
  Scenario: RBT24 Restore empty-leaf behavior after explicit table removal
    Given RBT: the only structural content is an empty table and there are no descendants or meaningful metadata
    When RBT: the last table is explicitly removed and the pass ends
    Then RBT: the empty leaf SHALL be removed reversibly while an empty section alone SHALL retain its existing settlement behavior

  @settlement-regression
  Scenario: Escape removes an empty childless block
    Given RBT: an edited block with no content, table, children or meaningful metadata and closed menus
    When RBT: Escape is pressed
    Then RBT: the pass SHALL end, focus SHALL release, the block SHALL be removed and one undo SHALL restore it

  @settlement-regression
  Scenario: Escape keeps an emptied block that still has children
    Given RBT: an edited text-empty block has children and closed menus
    When RBT: Escape is pressed
    Then RBT: the pass SHALL end with children and parent/order retained

  @settlement-regression
  Scenario: Escape with the open menu closes only the menu
    Given RBT: an open block editing menu
    When RBT: Escape is pressed
    Then RBT: only the menu SHALL close and the block SHALL not be deleted

  @settlement-regression
  Scenario: Escape leaves a non-empty block intact
    Given RBT: a block contains text or a validated empty table and no open popup/range/menu
    When RBT: Escape is pressed
    Then RBT: the block SHALL remain without a structural removal

  @RBT25
  Scenario: RBT25 Round-trip a simple table
    Given RBT: a representable simple top-header table containing pipes and backslashes
    When RBT: it is exported and reimported through the Tessera rich profile
    Then RBT: dimensions, text and header roles SHALL be semantically equal

  @RBT26
  Scenario: RBT26 Round-trip a rich matrix
    Given RBT: a matrix contains paragraphs, breaks, lists, headings, safe links, widths and supported typography
    When RBT: it is exported as a Tessera HTML fragment and reimported
    Then RBT: its supported semantics SHALL be equal without flattening cell content or headers

  @RBT27
  Scenario: RBT27 Retain an empty table and report unsupported semantics
    Given RBT: an empty valid table or a legacy table with unsupported opaque semantics
    When RBT: rich export is requested
    Then RBT: the empty table SHALL round-trip and unsupported semantics SHALL be reported before a lossy export is accepted
    And RBT: the source document and legacy profile fixtures SHALL remain unchanged

  @RBT30
  Scenario: RBT30 Round-trip a resized simple table
    Given RBT: an otherwise GFM-compatible table has an explicit resized column width
    When RBT: it is exported and reimported through the Tessera rich profile
    Then RBT: HTML SHALL be selected and the width and supported table semantics SHALL remain equal

  @RBT31
  Scenario: RBT31 Retain lists through the existing public document export
    Given RBT: a document contains a table with native bulleted and numbered lists and headings
    When RBT: the existing public document-to-Markdown entry point is invoked
    Then RBT: its table fragment SHALL use the shared rich table serializer and preserve the supported list/heading semantics on reimport
