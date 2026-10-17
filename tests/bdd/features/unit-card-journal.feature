@unit-card-journal
Feature: Journal blocks use the Unit Card surface
  Scenario: Native hierarchy controls share the journal block without legacy selection
    Given the journal has parent and leaf blocks and an ordinary page exists
    When the native hierarchy controls are used in reading and editing
    Then the journal has no choose-block mechanism and ordinary page selection remains available
