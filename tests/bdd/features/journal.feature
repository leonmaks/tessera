@phase-07 @editor-ui @tasks-journals @journal
Feature: Editable journal in the editor

  Scenario: Opening a journal day creates an editable, canonical page
    Given an empty local editor graph
    When I open journal day "2026-09-14" displayed as "14 Sep"
    Then the editor focus is on a page
    And that page is discoverable by canonical date "2026-09-14"
    And I can add a block to the journal page

  Scenario: Opening the same date is idempotent and survives reopening
    Given an empty local editor graph
    When I open journal day "2026-09-14" displayed as "14 Sep"
    And I write "Дневник" into the journal page
    And the journal data store is reopened
    And I open journal day "2026-09-14" displayed as "2026/09/14"
    Then the reopened journal page is the same journal page
    And that journal page still contains "Дневник"