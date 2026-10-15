@phase-10
@plugins
Feature: Plugin capability facade
  Scenario: A plugin command uses the registered semantic action
    Given a plugin facade with semantic capabilities
    When the plugin registers and invokes command "example/run"
    Then the plugin command action runs once

  Scenario: A plugin event failure is isolated after commit
    Given a plugin facade with semantic capabilities
    And one plugin change handler throws
    When a committed plugin graph change is published
    Then a later plugin change handler still receives it

  Scenario: A plugin exposes the Datalog facade without a raw write surface
    Given a plugin facade with semantic capabilities
    When the plugin runs a Datalog query
    Then the plugin DB exposes no raw transact capability

  Scenario: A plugin queries graph state through the App facade
    Given a plugin facade that exposes the App surface
    When the plugin queries app state
    Then the App query is served and exposes no raw database handle

  Scenario: A plugin App handler reacts to one committed operation
    Given a plugin facade that exposes the App surface
    And an App change handler is registered
    When a committed plugin graph change is published
    Then the App handler sees one committed operation context

  Scenario: A plugin mounts a named UI slot once
    Given a plugin facade that exposes UI slots
    When the plugin mounts a component under "sidebar"
    Then the UI slot renders from an immutable snapshot only

  Scenario: A duplicate UI-slot mount is rejected deterministically
    Given a plugin facade that exposes UI slots
    And a component is mounted under "sidebar"
    When the plugin mounts another component under "sidebar"
    Then the duplicate mount fails without replacing the original

  Scenario: A plugin unmounts a UI slot and releases its listener
    Given a plugin facade that exposes UI slots
    And a component is mounted under "sidebar"
    When the plugin unmounts "sidebar"
    Then the slot stops rendering and releases its listener