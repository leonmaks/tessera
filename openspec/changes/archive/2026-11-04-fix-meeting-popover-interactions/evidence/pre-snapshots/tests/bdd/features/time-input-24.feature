@time-input-24
Feature: Explicit24-hour time everywhere
  Scenario: Browser hour cycle cannot change journal or event time controls
    Given an en-US browser with journal blocks and meeting events
    When times are entered in the journal popover and event card
    Then all time controls and summaries use HH24 and invalid drafts never mutate saved values
