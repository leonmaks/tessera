@phase-09
@search
Feature: Rebuildable search
  Scenario: Keyword search works without semantic provider
    Given searchable blocks "A" and "B" contain "hello"
    When I keyword search "hello"
    Then search results are "A,B"

  Scenario: Committed update changes the index
    Given searchable block "A" contains "old term"
    When block "A" is updated to "new term"
    Then an updated block is no longer matched by its previous term "old"
    When I keyword search "new"
    Then search results are "A"

  Scenario: Equal keyword matches order deterministically
    Given searchable blocks "B" and "A" contain "match"
    When I keyword search "match"
    Then search results are "A,B"