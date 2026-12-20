@empty-row-click
Feature: Pointer placement on an empty reader row
  Scenario Outline: RCE01 A click places the editor caret on the indicated empty line
    Given a reading block with the <kind> blank-row fixture
    When I click its empty row
    Then typing saves text on the clicked row with the surrounding content unchanged
    Examples:
      | kind         |
      | plain        |
      | consecutive  |
      | paragraph    |
      | nested-title |
      | nested-body  |
