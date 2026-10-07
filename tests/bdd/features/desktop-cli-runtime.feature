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