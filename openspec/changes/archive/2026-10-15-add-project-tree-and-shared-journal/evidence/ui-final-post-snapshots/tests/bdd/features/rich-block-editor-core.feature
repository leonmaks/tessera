@phase-14 @editor-ui
Feature: Rich block editor core contract delta

  Scenario: An unknown future node survives a save round-trip opaque
    Given a rich document containing an unknown future block node
    When the document is parsed and serialized
    Then the unknown node SHALL be present verbatim in the output

  Scenario: An opaque node contributes no plain text
    Given a rich document with a known paragraph, an opaque node, and another known paragraph
    When the plain text is derived
    Then the plain text SHALL contain only the known paragraphs' text

  Scenario: Inner list content stays inside the block and never becomes a graph command
    Given a focused editor block holding inner list content
    When the editor confirms the block with Ctrl+Enter
    Then it sends a content.set intent for that block
    And it sends no split or insert command

  Scenario: Focus restores by block identity after a move
    Given a focused editor block with a logical caret position
    When focus is restored to the same block identity
    Then focus SHALL target that block at the logical position