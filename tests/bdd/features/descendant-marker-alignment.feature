@descendant-marker-alignment
Feature: Descendant triangle shares the level guide axis
  Scenario: Alignment survives nesting and presentation changes
    Given three journal parent levels and a leaf with level guides
    When descendants are toggled read edited resized and zoomed
    Then each footer triangle is centered on its descendant guide without graph changes

  @footer-readable-appearance
  Scenario: Footer triangle labels and dates share the readable journal breadcrumb color
    Given parent and leaf journal blocks with creation and modification dates
    When footers are read edited resized and descendants are toggled
    Then triangle fill and eight pixel metadata match the journal breadcrumb without presentation mutations
