@block-control-panel
Feature: Basic journal block control panel
  Scenario: Metadata is committed history rather than renderer time
    Given a block with persisted creation and modification history
    When metadata is read after replay failure and reopening
    Then its timestamps remain authoritative without new graph writes

  Scenario: Footer follows every journal text height
    Given short long multiline and nested journal blocks
    When their text is read edited resized and descendants toggled
    Then a twenty pixel footer holds the left triangle and right timestamp labels
