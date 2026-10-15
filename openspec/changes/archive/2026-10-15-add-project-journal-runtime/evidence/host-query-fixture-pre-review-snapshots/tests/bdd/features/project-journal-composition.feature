@project-journal-composition
Feature: Safe structural composition and history in one DB graph

  @CO08 @composition-admission
  Scenario: Rejected inverse preserves history
    Given the real structural contract CO08
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable

  @CO09 @composition-admission
  Scenario: Foreign conflict is not overwritten
    Given the real structural contract CO09
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable

  @CO01
  Scenario: Candidate remains isolated
    Given the real structural contract CO01
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable

  @CO02
  Scenario: Invalid preparation leaves no changes
    Given the real structural contract CO02
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable

  @CO03
  Scenario: Content and metadata commit together
    Given the real structural contract CO03
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable

  @CO04
  Scenario: Failed commit is retryable
    Given the real structural contract CO04
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable

  @CO05
  Scenario: Stale preparation is rejected
    Given the real structural contract CO05
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable

  @CO06
  Scenario: Content undo precedes association undo
    Given the real structural contract CO06
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable

  @CO07
  Scenario: Creation redo retains UUIDs and system facts
    Given the real structural contract CO07
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable

  @CO10
  Scenario: Composed subtree move preserves native observables
    Given the real structural contract CO10
    When its semantic operations and rejected inverse execute
    Then committed facts and both history stacks remain retryable
