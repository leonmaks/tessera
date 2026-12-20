@table-panel-space
Feature: Stable table settings above a visible table
  Scenario: TVH01 The opened form does not collapse over time
    Given TVH: a twenty-row table and the default sort form in a1280x900 window
    When TVH: settings remain idle for150 animation frames and at least2500ms
    Then TVH: height is stable within1CSS px, body is at least120CSS px and graph/history remain unchanged

  Scenario: TVH02 Use the window area over application chrome
    Given TVH: enough room exists above the table in the window but not in its editor pane
    When TVH: settings open
    Then TVH: the full form overlaps preceding text and application chrome without shifting the table

  Scenario: TVH03 Reserve exactly the missing space above the first table
    Given TVH: the first table is near the top without room for the form
    When TVH: settings open
    Then TVH: only the missing presentation space shifts the table below the usable panel without a graph mutation

  Scenario: TVH04 Closing reverses temporary layout
    Given TVH: the panel has shifted its table and the user has not scrolled
    When TVH: close, Escape and outside dismissal are exercised in repeated opening sessions
    Then TVH: original layout and offsets restore without accumulated space or lost input

  Scenario: TVH05 Long filters and errors retain a usable stable body
    Given TVH: ten conditions and an invalid operand in the filter form
    When TVH: content and selected section change
    Then TVH: the body stabilizes, drafts persist and close and Apply remain reachable

  Scenario: TVH06 Owner loss cleans up space and stale work
    Given TVH: an open shifted table with a pending asynchronous action
    When TVH: route, unmount, collapse or foreign replacement removes its session
    Then TVH: all owned space and resources disappear and stale callbacks cannot affect another table

  Scenario: TVH07 Table switching preserves distinct ownership
    Given TVH: two tables in one pane and another table in a second controller pane
    When TVH: the user explicitly switches targets
    Then TVH: space and drafts remain isolated and each pane has at most one owned reserve

  Scenario: TVH08 User scrolling is not replaced by obsolete offsets
    Given TVH: space was reserved and the user has since scrolled
    When TVH: settings close or the user clicks a new cell
    Then TVH: current valid context and the new caret remain after space removal

  Scenario: TVH09 Pins and saved Undo retain existing semantics
    Given TVH: a shifted pinned matrix with hidden columns and pending cell typing
    When TVH: the user sorts, saves and undoes
    Then TVH: the internal viewport and typed content remain intact and only the sort is undone

  Scenario: TVH10 Copy and persistence exclude presentation artifacts
    Given TVH: the open panel has reserved space above its table
    When TVH: full and visible copy, JSON, HTML and Markdown export and restart are inspected
    Then TVH: canonical data and applied settings retain their contracts without reserved-space markup or persistent open state

  Scenario: TVH11 Supported surfaces widths zoom and block heights
    Given TVH: page journal and event tables in reading and editing at supported widths and zoom values
    When TVH: each available automatic fixed and full height mode opens and closes settings
    Then TVH: useful settings and table context are accessible and the original preferred mode restores

  Scenario: TVH12 A tiny viewport permits sequential workspace access
    Given TVH: a190CSS px viewport or simulated keyboard-area reduction
    When TVH: the user scrolls between the form and its table
    Then TVH: both parts and dismissal remain reachable without progressive one-line collapse
