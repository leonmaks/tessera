Feature: Keyboard redo of a saved page action
  Scenario: Repeat an empty-table block removal and reopen the same page
    Given a page contains a childless block with only an empty headerless 1 by 1 table
    And the window is 760 by 190 pixels
    When the user deletes the table and saves the block
    And presses Ctrl+Z outside the editor
    Then the original empty table block returns
    When the user presses Ctrl+Shift+Z with document-body focus
    Then the same block is removed again in one history operation
    And the same page has no such block after a full Tessera restart

  Scenario: Page redo respects an editable control
    Given the page has an available redo operation
    When the user presses Ctrl+Shift+Z in the page title input
    Then the page redo operation remains available and does not change the graph
