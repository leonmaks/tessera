@descendant-marker-alignment
Feature: Descendant triangle shares the level guide axis
  Scenario: Alignment survives nesting and presentation changes
    Given three journal parent levels and a leaf with level guides
    When descendants are toggled read edited resized and zoomed
    Then each footer triangle is centered on its descendant guide without graph changes
