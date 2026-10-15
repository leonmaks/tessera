@phase-09
@graph-projection
Feature: Bounded graph projection
  Scenario: Projection respects node and edge caps
    Given a root block with three linked blocks
    When I project the neighborhood with 2 nodes and 1 edge
    Then the projection contains no more than 2 nodes and 1 edge