Feature: Adjacent block reorder through discoverable physical Alt arrow commands
  Scenario: BR01–BR05 move complete sibling subtrees without losing input or identity
    Given a journal and owned content roots with editable sibling subtrees
    When block reorder menu commands and physical Alt arrows are exercised
    Then reorder discovery boundaries history caret and retry scenarios pass
