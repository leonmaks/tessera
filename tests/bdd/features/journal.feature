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

  Scenario: Removing an empty journal day is one operation and one undo restores it
    Given an empty local editor graph
    When I open journal day "2026-09-14"
    And I remove the open journal day
    Then the removed day page is not a live page
    And the removal advanced the graph revision by exactly one
    When I undo the last editor command
    Then the removed day page is live again

  Scenario: A journal day that still has blocks survives a removal
    Given an empty local editor graph
    When I open journal day "2026-09-14"
    And I write "Заметка" into the journal page
    And I try to remove the open journal day
    Then the removal was not rejected
    And the removal did not change the graph revision
    And the day page is still a live page

  Scenario: A removal targeting an ordinary page is rejected without a graph change
    Given an empty local editor graph
    And an ordinary page "Обычная страница"
    When I try to remove that ordinary page
    Then the removal is rejected with an explanation
    And the removal did not change the graph revision
    And that ordinary page is still live

  Scenario: Reopening a removed day creates a fresh live canonical page
    Given an empty local editor graph
    When I open journal day "2026-09-14"
    And I remove the open journal day
    Then the removed day page is not a live page
    When I open journal day "2026-09-14"
    Then the reopened day page is not the removed page
    And that day page's stored title is "2026-09-14"
    And that page is discoverable by canonical date "2026-09-14"
