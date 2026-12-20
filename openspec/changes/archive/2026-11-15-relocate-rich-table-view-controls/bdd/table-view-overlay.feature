@table-view-overlay
Feature: Contextual table view placement and lifecycle
  Table settings stay beside their own table without changing document layout.
  This planning feature is not executable acceptance until implementation bindings exist.

  Scenario: TVP01 Reveal without changing the editor
    Given a table follows several paragraphs in an edited block
    When the user hovers it or puts the caret in any cell
    Then its labelled button SHALL appear beside that table and its settings SHALL stay closed
    And hover SHALL not move selection, scroll, graph revision or history

  Scenario: TVP02 Reach controls without a mouse
    Given a visible table on a touch device or a keyboard caret in that table
    When the user taps its button or invokes the named current-table action from the existing keyboard toolbar
    Then its settings SHALL open with accessible focus and existing cell Tab navigation SHALL remain unchanged

  Scenario: TVP03 Open above a table without reflow
    Given enough visible space above a table for its panel and8 CSS px gap
    When settings are opened and closed
    Then the panel bottom SHALL align8 CSS px above the table top and document/table rectangles and scroll offsets SHALL remain unchanged

  Scenario: TVP04 Stick then leave with the table
    Given a long table and an open standard overlay
    When the table scrolls upward past the pane top and then its bottom approaches the panel
    Then the panel SHALL first stay at the pane top inset and then move upward with the table bottom, clipped by the pane
    And complete table disappearance SHALL close the panel and later scrolling back SHALL not reopen it

  Scenario: TVP05 Respect nested and horizontal viewports
    Given a wide table inside a clipped block beneath a sticky header
    When outer and table-local scrolling, resizing or zoom changes occur
    Then the button and panel SHALL remain associated with the visible table host, within their application pane, and outside the application header
    And scrolling inside a table SHALL not confuse the canonical content bottom with the visible host bottom

  Scenario: TVP06 Use side space for a short table
    Given a short table with insufficient room above and enough room to its right
    When settings open
    Then the panel SHALL appear to the right without covering any visible cells or changing layout
    And its bottom MAY extend below the table while staying in the pane

  Scenario: TVP07 Use free vertical space on a narrow pane
    Given no side can fit the panel and free space above or below is at least160 CSS px
    When short-table settings open and their contents exceed available height
    Then the larger free area SHALL contain the panel with internal scrolling and reachable close/apply controls, leaving the table uncovered

  Scenario: TVP08 Enter a separate settings mode when space is insufficient
    Given the visual viewport cannot fit a usable panel beside or above/below a short table
    When settings open or a software keyboard removes the remaining space
    Then a labelled settings dialog confined to the current pane SHALL provide reachable fields and return action, with background interaction disabled in that pane
    And returning SHALL restore the table context without changing document layout, data or preferred block height

  Scenario: TVP09 Retain hover and explicit table ownership
    Given settings of table A are open and table B is nearby
    When the pointer crosses the gap to the panel and then hovers B
    Then A's form SHALL remain usable and target A
    And only explicit activation of B's button SHALL switch the one open form to B

  Scenario: TVP10 Close and reopen without applying draft filters
    Given an unapplied filter draft and an existing table selection
    When Escape closes an inner popup and then the form, which is reopened in the same table session
    Then the applied view SHALL remain unchanged, the draft SHALL return and no graph/history operation SHALL occur
    And explicit return SHALL restore the valid table selection while clicking another cell SHALL respect the new click

  Scenario: TVP11 Handle focus clipping and target removal
    Given focus in an open table form with unapplied input
    When scrolling clips the focused control, or the table is deleted or ambiguously replaced
    Then the panel SHALL close with safe visible focus and without automatic scrolling or unintended dispatch
    And a scroll-only dismissal SHALL retain the draft, while a lost table session SHALL not attach that draft to another table

  Scenario: TVP12 Retain composition and action errors
    Given an active IME composition or invalid filter operand
    When settings activation or filter application is attempted respectively
    Then composition SHALL finish before focus-moving activation, or validation SHALL preserve the form/input and announce the error
    And neither path SHALL discard cell content or apply invalid data

  Scenario: TVP13 Recover an entirely omitted table
    Given a headerless table whose rows are all hidden or filtered out
    When the user locates its local status and activates Show all
    Then an accessible table-local trigger/recovery region SHALL remain present and all omitted data SHALL be recoverable without a graph mutation

  Scenario: TVP14 Preserve pins and saved operations through the new controls
    Given a pinned matrix with hidden columns, resized widths and prior cell typing
    When the panel opens, changes section, applies a sort and closes, then sort is undone
    Then opening/section changes SHALL not resize the table viewport or alter pin requests, and Undo SHALL reverse only the sort while retaining prior typing
    And stale or pending operations SHALL use the existing recovery path without duplicate commands

  Scenario: TVP15 Preserve unsupported content and lifecycle
    Given an unsupported legacy table or empty supported1x1 table on any supported surface
    When settings are inspected, dismissed and the block is reopened or the desktop restarts
    Then unsupported content SHALL stay unchanged with a reason, empty tables SHALL survive, applied personal views SHALL restore under existing identity rules and open-panel state SHALL not persist
