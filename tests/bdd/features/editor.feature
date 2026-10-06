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
