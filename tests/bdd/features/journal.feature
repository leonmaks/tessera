@phase-07 @editor-ui @tasks-journals @journal
Feature: Editable journal in the editor

  Scenario: Opening a journal day stores the canonical ISO title
    Given an empty local editor graph
    When I open journal day "2026-09-14"
    Then the editor focus is on a page
    And that day page's stored title is "2026-09-14"
    And the snapshot marks that page as journal day "2026-09-14"
    And that page is discoverable by canonical date "2026-09-14"
    And I can add a block to the journal page

  Scenario: Opening the same date is idempotent and survives reopening
    Given an empty local editor graph
    When I open journal day "2026-09-14"
    And I write "Дневник" into the journal page
    And the journal data store is reopened
    And I open journal day "2026-09-14"
    Then the reopened journal page is the same journal page
    And that journal page still contains "Дневник"

  Scenario: Reopening repairs a legacy localized title without creating a second page
    Given an empty local editor graph
    When I open journal day "2026-09-14"
    And the stored day page title is rewritten to "8 октября 2026 г." like pre-fix storage
    When I open journal day "2026-09-14"
    Then the reopened journal page is the same journal page
    And that day page's stored title is "2026-09-14"
    And exactly one page carries canonical date "2026-09-14"

  Scenario: Renaming a journal day is rejected without changing the graph
    Given an empty local editor graph
    When I open journal day "2026-09-14"
    And I try to rename the journal day page to "Отменённое имя"
    Then the rename is rejected with an explanation
    And that day page's stored title is still "2026-09-14"
