@project-journal-domain
Feature: Pure project and shared event planning
  Plans describe one graph operation and never own mutable graph state.

  Scenario Outline: Frozen domain contract is observable
    Given the pure domain contract <case>
    When its validated semantic planning and composition checks execute
    Then its domain assertions pass without skipping behavior

    Examples:
      | case |
      | PD01 |
      | PD02 |
      | PD03 |
      | PD04 |
      | PD05 |
      | PD06 |
      | PD07 |
      | PD08 |
      | PD09 |
      | PD10 |
      | PD11 |
      | PD12 |
