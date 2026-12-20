Feature: Committed history survives a full restart
  Scenario: Undo a saved restoration sequence after restarting the desktop
    Given a saved empty headerless one-cell table block
    And its deletion was undone, repeated, and undone again
    When the desktop process shuts down and reopens the same graph
    And the user presses Ctrl+Z from document-body focus in a 760 by 190 window
    Then one revision removes the original block
    And the page remains open without that block after another restart

  Scenario: Restore redo and retain rejected operations
    Given a local graph with committed editor history and an undone operation
    When the graph is reopened
    Then redo remains available
    And a conflicting or failed inverse leaves the saved history intact
