@journal-block-height
Feature: Journal block height and text-end disclosure
  Scenario: Journal block presentation remains stable through editing
    Given journal blocks with short wrapped and multiline content and a chosen height
    When the reader resizes edits leaves returns and double-clicks the bottom edge
    Then browser checks preserve height rounded hover text-end disclosure and graph identity
