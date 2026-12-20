@rich-section-insertion
Feature: rich-editor-section-19 creation of a nested section at the body caret
  Scenario Outline: Menu creates a nested section at the exact current body caret
    Given an editable section body at depth <depth> with <row> and caret at <offset>
    When I use the existing block menu to create a nested section
    Then the exact split document and one semantic save are observed
    Examples:
      | depth | row       | offset |
      | 1     | paragraph | 5      |
      | 1     | heading   | 9      |
      | 2     | paragraph | 0      |
      | 2     | breaks    | 6      |
      | 3     | heading   | 5      |
      | 3     | empty     | 0      |

  Scenario: A section title is not a nested insertion target
    Given an editable section body at depth 2 with paragraph and caret at 5
    When I move the caret to the owning section title
    Then nested creation is unavailable and the original snapshot is unchanged

  Scenario: One shared undo restores the document before creation
    Given an editable section body at depth 3 with heading and caret at 5
    When I use the existing block menu to create a nested section
    Then the exact split document and one semantic save are observed
    And one shared undo restores the original nested document

  Scenario: RES19-01 An open menu uses the latest eligible caret
    Given an editable section body at depth 2 with heading and caret at 1
    When I move to offset 5 while the same editing menu is open
    Then insertion splits at the latest caret, not the original position

  Scenario: RES19-01 An ended editing pass cannot supply the target
    Given two editable blocks on the same page and the first menu open at offset 1
    When I end that pass and open the second menu at a different caret without reloading
    Then insertion changes only the active block and uses its caret

  Scenario: RES19-03 Keyboard activation keeps local disclosure and independent typography
    Given a saved closed ancestor locally expanded over a marked heading
    When I create a nested section from the menu with the keyboard
    Then the new title takes plain text and the ancestor stays locally open

  Scenario: RES19-05 A rejected save keeps the nested draft available for retry
    Given an editable section body at depth 2 with paragraph and caret at 5
    Then a rejected creation is kept locally and an explicit retry persists it

  Scenario: RES19-04 An empty new title renders when editing ends before acknowledgement
    Given an editable section body at depth 2 with paragraph and caret at 5
    Then ending the pass while the creation save is pending shows an empty readable title and retains the draft

  Scenario: RES19-05 A stale save preserves a newer graph revision and the nested draft
    Given an editable section body at depth 2 with paragraph and caret at 5
    Then a concurrent content change prevents the nested draft from overwriting it

  Scenario Outline: RES19-06 Arrow keys keep the new section's caret and effective typography stable
    Given an editable section body at depth 2 with heading and caret at 5
    When I create a nested section and type a blank line in its <part>
    Then vertical arrows visit the blank line in both directions with stable font, size and caret height
    Examples:
      | part  |
      | title |
      | body  |
