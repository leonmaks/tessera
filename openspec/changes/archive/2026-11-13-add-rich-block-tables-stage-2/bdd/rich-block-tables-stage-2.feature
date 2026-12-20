# Planning blueprint only; not installed in the active test suite.
@rich-tables-stage-2
Feature: Saved table sorting and personal table views

  Scenario: RTS201 Stable whole-row sort
    Given a rectangular matrix contains duplicate keys and distinct formatted rows
    When ascending and descending sorting are applied
    Then equal keys SHALL retain their preceding relative order in both directions; the top header SHALL remain first and left headers SHALL travel with their complete rows

  Scenario: RTS202 Include hidden records without dropping them
    Given some rows are filtered out or manually hidden
    When the user sorts the table
    Then all data rows SHALL participate once, no row SHALL disappear from storage and hidden-row settings SHALL follow their rows

  Scenario: RTS203 Repeat an already satisfied sort
    Given the selected ordering already holds
    When the same sort is requested
    Then document, selection, graph revision, history and publication count SHALL remain unchanged

  Scenario: RTS204 Compare rich and empty cells
    Given keys occur in paragraphs, headings and lists with marks, whitespace and empty cells
    When text sorting runs
    Then semantic text alone SHALL decide order, equivalent keys SHALL be stable and empties SHALL remain last without rewriting content

  Scenario: RTS205 Reject ambiguous typed sorting
    Given a numeric column contains 12, 2 and 1,000 or a date column contains an impossible date
    When the matching typed sort is requested
    Then the complete document SHALL stay unchanged with an accessible reason naming the invalid cell

  Scenario: RTS206 Validate filter operands
    Given an existing valid filter is active
    When an invalid date or numeric operand is applied
    Then the prior filter and data SHALL remain intact and the input SHALL remain correctable

  Scenario: RTS207 Undo before and after acknowledgement
    Given typing precedes an effective sort
    When the sort is undone locally or after saved acknowledgement
    Then one Undo SHALL restore the prior row order and keep preceding typing without duplicate publication
    And row-permutation validation SHALL preserve the existing full-document acceptance and rejection behavior

  Scenario: RTS208 Reject stale sorting
    Given a predecessor save fails or a foreign writer advances revision
    When a sort is requested or its save is rejected
    Then the predecessor failure SHALL prevent applying the sort, or the stale complete draft SHALL stay recoverable without overwriting the foreign commit

  Scenario: RTS209 Keep graph and reference identity
    Given cells contain real references and code-marked reference-like literals
    When a sort saves and is undone
    Then only canonical row order and derived text order SHALL change while UUID/tree/page and semantic reference sets remain intact

  Scenario: RTS210 Combine text numeric and date predicates
    Given a rich table has a header and matching, invalid typed and empty data values
    When several valid AND conditions are applied
    Then only matching data rows SHALL be displayed, invalid typed values SHALL not match and header/data counts SHALL be correct

  Scenario: RTS211 Recover from zero results
    Given a filter matches no data rows
    When the user inspects the table and clears filters
    Then an empty-result message and keyboard-reachable recovery control SHALL be shown and all manually unhidden rows SHALL return without a graph mutation

  Scenario: RTS212 Reject excessive filter input
    Given ten conditions or a 1000-character operand is already present
    When an eleventh condition or oversized operand is submitted
    Then the operation SHALL be rejected accessibly before changing the active view

  Scenario: RTS213 Hide and restore independently
    Given a table has manually hidden rows and columns and active filters
    When one row or column is restored
    Then the restored item SHALL still obey active filters and all other hiding settings SHALL remain unchanged

  Scenario: RTS214 Protect headers and last visible column
    Given a matrix has both header bands or only one column remains visible
    When hiding a header band or the last visible column is attempted
    Then it SHALL be unavailable with a specific reason and no state or graph change

  Scenario: RTS215 Recover every omitted item
    Given all data rows have been omitted and some columns are hidden
    When Show all and then reset view are used
    Then the complete data SHALL reappear, Show all SHALL retain pins and reset view SHALL restore the default unpinned view

  Scenario: RTS216 Restore only the matching personal view
    Given a saved view belongs to one unchanged table in one graph
    When the browser reloads or the desktop host restarts
    Then that table alone SHALL restore its view and other tables, graphs and devices SHALL stay independent

  Scenario: RTS217 Remap known local changes
    Given rows or columns have personal hiding and filter settings
    When a local sort, explicit dimension edit or its Undo is accepted
    Then exactly mapped preferences SHALL follow surviving items and newly inserted items SHALL start manually unhidden

  Scenario: RTS218 Fail open on foreign replacement
    Given a preference baseline or table address no longer matches after a foreign change
    When the affected table is read or edited
    Then its complete content SHALL be visible, stale preferences SHALL not hide different items and the reset SHALL be announced

  Scenario: RTS219 Survive broken preference storage
    Given storage is corrupt, unavailable or full
    When a view is changed or loaded
    Then the table SHALL remain usable with a nonblocking explanation and no graph write

  Scenario: RTS220 Retain an edited nonmatching row
    Given a matching row is actively edited with IME
    When its value stops matching the applied filter
    Then composition and the draft SHALL survive, the row SHALL remain visible until the user leaves it and then the view/counts SHALL update

  Scenario: RTS221 Reject a range crossing hidden cells
    Given visible selected endpoints span an omitted physical row or column
    When paste, clear, cut or rectangular copy is requested
    Then the operation SHALL fail before dispatch with a reveal-first reason and hidden data, selection and history SHALL stay intact

  Scenario: RTS222 Reveal before destructive structure
    Given a table omits data and a resize or row/column deletion is requested
    When the controls are inspected or used
    Then resizing SHALL preserve widths across the full canonical column and deletion SHALL remain unavailable until Show all

  Scenario: RTS223 Hide the focused cell accessibly
    Given the caret is in a row or column chosen for manual hiding
    When hide is applied
    Then focus SHALL move to a labelled table control and the draft SHALL remain recoverable without an extra graph save

  Scenario: RTS224 Pin each axis and the matrix corner
    Given a matrix has both header bands
    When top, left and both pin modes are used while scrolling in both directions
    Then only the requested bands SHALL stay visible, the corner SHALL remain readable with correct scopes and data SHALL remain unchanged

  Scenario: RTS225 Explain absent headers
    Given a table has no top or left header semantics
    When pin controls are inspected
    Then the corresponding controls SHALL be disabled with reasons and SHALL not manufacture headers

  Scenario: RTS226 Resize zoom and focus under pins
    Given a pinned table has hidden columns and resized widths
    When it is read, edited and keyboard-navigated at 360/1280px and zoom 0.5/1/2
    Then offsets SHALL remain aligned, focused cells and controls SHALL remain visible and the main pane SHALL not scroll horizontally
    And insufficient width SHALL suspend only the left sticky effect with an explanation, retain the requested pin choice and restore it automatically when sufficient width returns

  Scenario: RTS227 Retain unsupported legacy tables
    Given a saved table is ragged, merged, opaque or exceeds authoring bounds
    When stage2 controls are inspected or invoked
    Then they SHALL explain unavailability and the original table SHALL remain readable and byte-preserved

  Scenario: RTS228 Keep empty-table settlement and local view semantics
    Given an empty 1x1 table is viewed on a page, journal or event surface
    When view controls, Escape and settlement are used
    Then view-only actions SHALL leave graph/history unchanged and the existing empty-table preservation contract SHALL hold

  Scenario: RTS229 Reach controls without a pointer
    Given a keyboard user has an active view and an open filter popup
    When the user changes settings, inspects blocked actions and presses Escape
    Then names, states, reasons and result counts SHALL be accessible and only the innermost popup SHALL close
    And non-table journal menu closure SHALL restore the existing frame appearance and preserve editor focus and identity

  Scenario: RTS230 Export complete data from a restricted view
    Given filters and manual hiding omit different rows and columns
    When full table copy or rich export is requested
    Then all canonical content SHALL be exported in saved order without personal settings and reimport SHALL preserve the complete supported table

  Scenario: RTS231 Explicitly copy the visible rectangle
    Given visible rows and columns are separated by hidden physical coordinates
    When Copy visible table is explicitly chosen
    Then an independent rectangular fragment SHALL include exactly visible cells with supported rich semantics and no canonical or preference mutation

  Scenario: RTS232 Reject empty or unsupported visible export
    Given no data rows are visible or the visible fragment cannot be represented losslessly
    When visible-table copy is requested
    Then an accessible reason or explicit loss report SHALL be returned before clipboard publication and the original data SHALL remain recoverable

  Scenario: RTS233 Navigate visible cells without appending hidden data
    Given a table has omitted rows or columns and an existing following paragraph
    When Tab or Shift+Tab traverses its visible cells
    Then omitted cells SHALL be skipped and final-visible-cell Tab SHALL reach the following paragraph without a graph edit
    And after Show all the original append-last-row rule SHALL apply again
    And contextual Shift+Tab help SHALL explicitly identify the first cell among visible cells and the paragraph before the table

