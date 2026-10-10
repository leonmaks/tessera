@phase-07 @editor-ui
Feature: Semantic browser editor

  Scenario: Plain Enter adds a line inside the block and never splits
    Given a focused editor block "B" with content "Hello world" and caret 6
    When the editor receives the plain Enter key
    Then no block command is sent

  Scenario: Ctrl+Enter commits the pending rich document
    Given a focused editor block "B" with content "Hello world" and caret 0
    And the editor holds a rich document for "B"
    When the editor receives Ctrl+Enter
    Then it sends a content.set intent for block "B"

  Scenario: Shift+Enter sends a soft-break intent
    Given a focused editor block "B" with content "Hello world" and caret 6
    When the editor receives Shift+Enter
    Then it sends a soft-break intent for block "B"

  Scenario: Collapse is renderer-local
    Given an expanded editor block "B" with descendants
    When the editor collapses block "B"
    Then descendants of "B" are hidden without a graph command

  Scenario: Tab applies to the selected block set
    Given editor blocks "A" and "B" are selected
    When the editor receives the Tab key
    Then it sends indent intent for blocks "A,B"

  Scenario: A stale child patch requests an authoritative reload
    Given an editor with a stale-child reload gateway
    When the editor receives a stale child patch for "parent"
    Then it requests a child reload for "parent"

  # Shipped-surface acceptance for the open finding TESSERA-INTERIOR-EDIT-LINEBREAK (fix-interior-edit-linebreak).
  # These observe the real editor over the served host; the step spawns the e2e spec and greps the
  # "interior-edit:" title so a renamed or unexecuted test cannot turn the gate green silently.
  Scenario: Interior delete removes exactly one character
    When the shipped editor interior-edit scenario "interior-edit: an interior Delete removes exactly one character with no extra line break" runs
    Then the shipped editor interior-edit contract passes

  Scenario: Recommit without edits preserves block content
    When the shipped editor interior-edit scenario "interior-edit: recommitting an unchanged block preserves persisted content byte-for-byte" runs
    Then the shipped editor interior-edit contract passes

  # Shipped-surface acceptance for the open finding TESSERA-RICH-SAVE-BOUNDARY
  # (fix-rich-save-boundary-and-layout). Same spawn-and-grep discipline as above: the step runs
  # the named e2e scenario against the served host, so a renamed or skipped test cannot pass.
  Scenario: Editor cannot create a mark the canonical document rejects
    When the shipped editor save-boundary scenario "save-boundary: default shortcut formatting cannot break the block save" runs
    Then the shipped editor save-boundary contract passes

  Scenario: A rejected block save is reported with a reason
    When the shipped editor save-boundary scenario "save-boundary: a rejected save is reported with its reason and retry stays honest" runs
    Then the shipped editor save-boundary contract passes

  # Shipped-surface acceptance for the open finding TESSERA-CARET-JUMPS-TO-START: the caret the user
  # placed must survive whatever the renderer does around the editor. Same spawn-and-grep discipline
  # as above — the step runs the named e2e scenario against the served host.
  Scenario: Background autosave does not move the caret
    When the shipped editor caret-stability scenario "caret-stability: caret stays put across a background autosave commit of the same block" runs
    Then the shipped editor caret-stability contract passes

  Scenario: Clicking inside a block places the caret at the clicked character
    When the shipped editor caret-stability scenario "caret-stability: clicking inside a committed block puts the caret where it was clicked" runs
    Then the shipped editor caret-stability contract passes

  Scenario: Ctrl+Home and Ctrl+End move the caret inside the block
    When the shipped editor caret-stability scenario "caret-stability: Ctrl+Home and Ctrl+End move the caret to the ends of the block" runs
    Then the shipped editor caret-stability contract passes
