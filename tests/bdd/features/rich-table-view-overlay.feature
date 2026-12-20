@table-view-overlay
Feature: Contextual table view placement and lifecycle
  Table settings stay beside their own table without changing document layout.
  This planning feature is not executable acceptance until implementation bindings exist.

  Scenario: TVP01 Reveal without changing the editor
    Given TVP: a table follows several paragraphs in an edited block
    When TVP: the user hovers it or puts the caret in any cell
    Then TVP: its labelled button SHALL appear beside that table and its settings SHALL stay closed
    And TVP: hover SHALL not move selection, scroll, graph revision or history

  Scenario: TVP02 Reach controls without a mouse
    Given TVP: a visible table on a touch device or a keyboard caret in that table
    When TVP: the user taps its button or invokes the named current-table action from the existing keyboard toolbar
    Then TVP: its settings SHALL open with accessible focus and existing cell Tab navigation SHALL remain unchanged

  Scenario: TVP03 Open above a table without reflow
    Given TVP: enough visible space above a table for its panel and8 CSS px gap
    When TVP: settings are opened and closed
    Then TVP: the panel bottom SHALL align8 CSS px above the table top and document/table rectangles and scroll offsets SHALL remain unchanged

  Scenario: TVP04 Stick then leave with the table
    Given TVP: a long table and an open standard overlay
    When TVP: the table scrolls upward past the pane top and then its bottom approaches the panel
    Then TVP: the panel SHALL first stay at the pane top inset and then move upward with the table bottom, clipped by the pane
    And TVP: complete table disappearance SHALL close the panel and later scrolling back SHALL not reopen it

  Scenario: TVP05 Respect nested and horizontal viewports
    Given TVP: a wide table inside a clipped block beneath a sticky header
    When TVP: outer and table-local scrolling, resizing or zoom changes occur
    Then TVP: the button and panel SHALL remain associated with the visible table host, within their application pane, and outside the application header
    And TVP: scrolling inside a table SHALL not confuse the canonical content bottom with the visible host bottom

  Scenario: TVP06 Use side space for a short table
    Given TVP: a short table with insufficient room above and enough room to its right
    When TVP: settings open
    Then TVP: the panel SHALL appear to the right without covering any visible cells or changing layout
    And TVP: its bottom MAY extend below the table while staying in the pane

  Scenario: TVP07 Use free vertical space on a narrow pane
    Given TVP: no side can fit the panel and free space above or below is at least160 CSS px
    When TVP: short-table settings open and their contents exceed available height
    Then TVP: the larger free area SHALL contain the panel with internal scrolling and reachable close/apply controls, leaving the table uncovered

  Scenario: TVP08 Enter a separate settings mode when space is insufficient
    Given TVP: the visual viewport cannot fit a usable panel beside or above/below a short table
    When TVP: settings open or a software keyboard removes the remaining space
    Then TVP: a labelled settings dialog confined to the current pane SHALL provide reachable fields and return action, with background interaction disabled in that pane
    And TVP: returning SHALL restore the table context without changing document layout, data or preferred block height

  Scenario: TVP09 Retain hover and explicit table ownership
    Given TVP: settings of table A are open and table B is nearby
    When TVP: the pointer crosses the gap to the panel and then hovers B
    Then TVP: A's form SHALL remain usable and target A
    And TVP: only explicit activation of B's button SHALL switch the one open form to B

  Scenario: TVP10 Close and reopen without applying draft filters
    Given TVP: an unapplied filter draft and an existing table selection
    When TVP: Escape closes an inner popup and then the form, which is reopened in the same table session
    Then TVP: the applied view SHALL remain unchanged, the draft SHALL return and no graph/history operation SHALL occur
    And TVP: explicit return SHALL restore the valid table selection while clicking another cell SHALL respect the new click

  Scenario: TVP11 Handle focus clipping and target removal
    Given TVP: focus in an open table form with unapplied input
    When TVP: scrolling clips the focused control, or the table is deleted or ambiguously replaced
    Then TVP: the panel SHALL close with safe visible focus and without automatic scrolling or unintended dispatch
    And TVP: a scroll-only dismissal SHALL retain the draft, while a lost table session SHALL not attach that draft to another table

  Scenario: TVP12 Retain composition and action errors
    Given TVP: an active IME composition or invalid filter operand
    When TVP: settings activation or filter application is attempted respectively
    Then TVP: composition SHALL finish before focus-moving activation, or validation SHALL preserve the form/input and announce the error
    And TVP: neither path SHALL discard cell content or apply invalid data

  Scenario: TVP13 Recover an entirely omitted table
    Given TVP: a headerless table whose rows are all hidden or filtered out
    When TVP: the user locates its local status and activates Show all
    Then TVP: an accessible table-local trigger/recovery region SHALL remain present and all omitted data SHALL be recoverable without a graph mutation

  Scenario: TVP14 Preserve pins and saved operations through the new controls
    Given TVP: a pinned matrix with hidden columns, resized widths and prior cell typing
    When TVP: the panel opens, changes section, applies a sort and closes, then sort is undone
    Then TVP: opening/section changes SHALL not resize the table viewport or alter pin requests, and Undo SHALL reverse only the sort while retaining prior typing
    And TVP: stale or pending operations SHALL use the existing recovery path without duplicate commands

  Scenario: TVP15 Preserve unsupported content and lifecycle
    Given TVP: an unsupported legacy table or empty supported1x1 table on any supported surface
    When TVP: settings are inspected, dismissed and the block is reopened or the desktop restarts
    Then TVP: unsupported content SHALL stay unchanged with a reason, empty tables SHALL survive, applied personal views SHALL restore under existing identity rules and open-panel state SHALL not persist
