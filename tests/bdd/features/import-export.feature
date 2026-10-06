@phase-08
Feature: Semantic import and export

  Scenario: Reference survives Markdown round trip
    Given a graph block "B" contains a reference to page "Architecture"
    When the graph is exported to Logseq-compatible Markdown
    And the Markdown is imported into a new graph
    Then the normalized graph still contains the same semantic reference

  Scenario: Node property survives Markdown round trip
    Given a graph block "B" has property "Owner" set to page "Alice"
    When the graph is exported to Logseq-compatible Markdown
    And the Markdown is imported into a new graph
    Then the normalized graph still contains property "Owner" with value "Alice"

  Scenario: Tag survives Markdown round trip
    Given a graph block "B" contains tag "priority"
    When the graph is exported to Logseq-compatible Markdown
    And the Markdown is imported into a new graph
    Then the normalized graph still contains a tag "priority"

  Scenario: Embedded asset reference survives Markdown round trip
    Given a graph block "B" contains an asset link to "assets/logo.png"
    When the graph is exported to Logseq-compatible Markdown
    And the Markdown is imported into a new graph
    Then the normalized graph still contains the same asset reference

  Scenario: Input exceeding the resource limit is rejected deterministically
    Given an import configured with a depth limit of 2
    When importing input nested deeper than the limit
    Then import SHALL fail with a deterministic import-limit error
