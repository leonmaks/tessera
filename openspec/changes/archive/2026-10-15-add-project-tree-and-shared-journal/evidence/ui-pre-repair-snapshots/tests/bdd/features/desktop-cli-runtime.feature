@desktop-cli-runtime
Feature: Desktop CLI runtime
  Scenario: A healthy graph owner is reused
    Given a healthy graph daemon owns "graph"
    When another runtime starts "graph"
    Then it reuses the existing graph daemon

  Scenario: A stale owner is replaced by a new writer
    Given a stalled graph daemon owns "graph"
    When another runtime starts "graph"
    Then it takes over writing ownership

  Scenario: Only semantic invokes are accepted
    Given a graph daemon owns "graph"
    When it invokes a semantic block command
    Then the command is delegated to the graph port
    When it invokes a raw datom mutation
    Then the mutation is rejected

  Scenario: A backup snapshot is restorable
    Given a graph daemon owns "graph" with a live transaction
    When the daemon produces a backup snapshot
    Then the snapshot restores a current graph with its committed facts

@phase-11
  Scenario: The runtime lists its owned graph-bound servers
    Given a graph daemon owns "graph"
    When the runtime lists its servers
    Then the server list contains the owning runtime without a raw database handle

@phase-11
  Scenario: A client checks daemon health
    Given a healthy graph daemon owns "graph"
    When the runtime checks the daemon health
    Then the daemon reports live health over its control surface

@phase-11
  Scenario: A CLI client invokes only semantic commands and can restore a backup
    Given a graph daemon owns "graph" with a live transaction
    When a CLI client invokes a semantic command and restores the snapshot
    Then the CLI received no raw database handle and the snapshot restored committed facts

  Scenario: Edits persist without any confirmation when typing pauses
    Given an editor with two pending block drafts
    When the typing pause passes the autosave window
    Then both drafts are committed through semantic content commands without any user action
    And the save status reaches the fully-saved state

  Scenario: Closing acknowledges pending work and exits without a prompt
    Given a closing desktop window with pending drafts that the graph accepts
    When the close flow flushes the drafts
    Then no save cancel discard dialog is ever consulted
    And the close decision allows exit only because every draft was acknowledged

  Scenario: Relaunch restores page selection and drafts
    Given a session snapshot with a page, a collapsed set, a selection and one draft
    When a fresh shell restores that snapshot against the same live graph
    Then the page, collapsed set, selection and draft text are restored unchanged

  Scenario: Ctrl+wheel zoom survives restart
    Given a zoom level raised through ctrl+wheel steps
    When a fresh shell loads the persisted settings
    Then the level equals the last applied value within the bounded limits

@portable
  Scenario: The portable launcher relocates profile and graph into the deployment folder
    Given a deployment folder holding the Linux runtime with an echo binary
    When the Linux portable launcher starts from that folder
    Then the runtime receives the deployment profile directory as its user data location
    And the runtime receives the deployment data directory as its graph path

@portable
  Scenario: The shipped launcher carries no isolation-disabling option
    Then the Linux portable launcher script refuses any sandbox-disabling option
    And the Windows portable launcher script refuses any sandbox-disabling option

@portable
  Scenario: A missing runtime directory is refused with a non-zero exit
    Given a deployment folder without a runtime
    When the Linux portable launcher starts from that folder
    Then the launcher fails with a non-zero exit naming the runtime path it expected

@portable
  Scenario: An unwritable data location is reported with the path it tried
    Given the built Electron desktop client
    When the packaged desktop scenario "graph path cannot be created" runs as the only selected test
    Then its observable desktop contract passes