Feature: Undo saved page actions from body focus
  Scenario: Undo again after repeating the removal of an empty table block
    Given a saved empty headerless one-cell table block
    And its saved removal was undone then repeated with Ctrl+Shift+Z
    And the document body still has focus
    When the user presses Ctrl+Z
    Then one history operation restores the original block and table
    And a full desktop restart preserves them
