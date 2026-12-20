@block-control-panel
Feature: Journal outline and committed timestamps
  Scenario: Metadata is committed history rather than renderer time
    Given a block with persisted creation and modification history
    When metadata is read after replay failure and reopening
    Then its timestamps remain authoritative without new graph writes

  Scenario: Every journal text height keeps the gutter and omits the footer
    Given short long multiline and nested journal blocks
    When their text is read edited resized and descendants toggled
    Then the journal gutter toggles descendants and only a single block tab shows timestamps
