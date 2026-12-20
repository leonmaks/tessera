@native-oracle-launch
Feature: Pinned native oracle launch preserves behavior without package-manager bootstrap
  Scenario: NOR01 Native launch retains pin protection argv cwd and failures
    Given NOR: an installed native oracle shim and a package manager that must not run
    When NOR: the pinned runner executes the declared oracle command
    Then NOR: exact arguments working directory pin rejection and native exits are preserved
