@project-journal-query-budget
Feature: Existing workspace Datalog reads retain their semantics at the project journal workload
  Canonical metadata and snapshots remain complete while private queries evaluate only relevant facts.

  Scenario: QB01 A project tree and journal with36 meetings are readable
    Given a real file graph with38 project nodes and36 meetings with canonical rich bodies
    When its project tree and general and scoped journals are queried at the unchanged limits
    Then all38 nodes and36 unique meeting references must be returned with the full original snapshot
    And query workload graph facts and revision must remain unchanged

  Scenario: QB02 Relevant negative and date clauses retain their meaning
    Given linked parent and child projects, an orphan note, a dated task, legacy daily content and a stored tombstoned meeting
    When direct, descendant, Without Project and task date queries run after a linked event creation is undone
    Then only the matching live UUIDs, coalesced task roles and original daily roots must be returned
    And query workload graph facts and revision must remain unchanged

  Scenario: QB03 Query bounds still reject without partial results
    Given two saved events in a real file graph
    When a journal result limit or date window is exceeded
    Then each read must fail with its existing query limit error
    And query workload graph facts and revision must remain unchanged
