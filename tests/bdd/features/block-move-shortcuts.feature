Feature: Unified Alt arrow block movement
  Scenario: UM01 UM02 UM03 discover and execute exact Alt nesting with preserved editing context
    Given editable sibling subtrees in the unified movement journal
    When the menu and exact Alt horizontal movement gestures are exercised
    Then movement hints identity caret boundaries and protected context scenarios pass
