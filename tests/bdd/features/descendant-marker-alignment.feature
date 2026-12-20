@descendant-marker-alignment
Feature: Parent bullet shares the level guide axis
  Scenario: Alignment survives nesting and presentation changes
    Given three journal parent levels and a leaf with level guides
    When descendants are toggled read edited resized and zoomed
    Then each bullet is centered on its descendant guide without graph changes

  @footer-readable-appearance
  Scenario: Dates are only shown in a separate editor
    Given parent and leaf journal blocks with creation and modification dates
    When journal entries are read edited resized and descendants are toggled
    Then the solo view shows committed timestamps without presentation mutations
