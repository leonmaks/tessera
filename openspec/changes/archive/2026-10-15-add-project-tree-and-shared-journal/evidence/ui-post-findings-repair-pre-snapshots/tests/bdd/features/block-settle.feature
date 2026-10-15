@phase-14 @editor-ui @editor @block-settle
Feature: Settling the final content of an edited block

  Scenario: An emptied leaf block is removed when the editing pass ends
    Given an editor graph holding a page "Notes"
    And a page block "Первая строка"
    And a page block "Вторая строка"
    When I settle the tracked block with an empty document
    Then the tracked block is not a live block
    And the settle advanced the graph revision by exactly one
    And the live page blocks are "Первая строка"
    When I undo the settle in the editor graph
    Then the tracked block is a live block again
    And the live page blocks are "Первая строка,Вторая строка"

  Scenario: An emptied block that has children is kept
    Given an editor graph holding a page "Notes"
    And a page block "Родитель"
    And a child block "Потомок" of the tracked block
    When I settle the tracked block with an empty document
    Then the tracked block is a live block with content ""
    And the child block keeps its parent and order
    And the settle advanced the graph revision by exactly one

  Scenario: A settle that ends with text stores that content
    Given an editor graph holding a page "Notes"
    And a page block "Черновик"
    When I settle the tracked block with the document "Итоговый текст"
    Then the tracked block is a live block with content "Итоговый текст"
    And the settle advanced the graph revision by exactly one

  Scenario: Settling a block that is already gone changes nothing
    Given an editor graph holding a page "Notes"
    And a page block "Исчезнет"
    When I delete the tracked block
    And I settle the tracked block with an empty document
    Then the settle did not change the graph revision
