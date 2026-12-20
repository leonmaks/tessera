@table-row-dom-permutation
Feature: Stable native rendering of unchanged rich table rows
  Scenario: Sorting and undo retain complete existing row DOM
    Given RDP: a rich table with headers and sixteen distinct mixed-content data rows
    When RDP: the user alternates eight stable sorts and undoes the last sort
    Then RDP: unchanged rows move intact without rewriting or recreating cell content

  Scenario: Arbitrary permutations do not suppress real edits
    Given RDP: the permanent seeded permutation corpus
    When RDP: twenty complete row permutations are followed by a duplicate replacement and text edit
    Then RDP: permutations retain row DOM and native reconciliation publishes and undoes the real edit
