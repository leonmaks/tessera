@electron-desktop
Feature: Independent and safe desktop editor
  Scenario: Saved graph survives desktop runtime restart
    Given an isolated desktop graph host
    When a desktop page is saved and the host restarts
    Then the desktop page remains persisted

  Scenario: Concurrent desktop clients share the writer
    Given an isolated desktop graph host
    When another desktop client opens the same graph
    Then the original writer remains the only owner

  Scenario: Unauthorized graph requests
    Given an isolated desktop graph host
    When an unauthenticated caller requests the graph
    Then the desktop request is rejected without changing revision

  Scenario Outline: Closing follows the flush outcome alone
    Given a close flush outcome of "<saved>"
    When the flush outcome is evaluated for closing
    Then desktop closing is "<allowed>"
    Examples:
      | saved | allowed |
      | true  | true    |
      | false | false   |

  Scenario: Hostile content cannot navigate the desktop shell
    When a note targets an untrusted native URL
    Then the desktop navigation is denied

  Scenario Outline: Native desktop acceptance
    Given the built Electron desktop client
    When the native desktop scenario "<scenario>" runs
    Then its observable desktop contract passes
    Examples:
      | scenario           |
      | SQLite runtime     |
      | renderer isolation |
      | close:             |
      | export:            |
      | startup failure    |
      | ownership:         |
      | packaged:          |
      | cross-shell:       |
