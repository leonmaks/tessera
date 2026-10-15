@project-journals @runtime-carrier
Feature: Authoritative shared journal runtime
  One worker commits semantic operations and returns coherent canonical resources.
  These PR contracts are runtime acceptance, not full UI acceptance of the original PJ examples.

  Scenario: PR01 Canonical capture commits once
    Given the runtime contract PR01
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR02 Lost ACK restart conflict and reversed creation
    Given the runtime contract PR02
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR03 Shared projections retain one identity
    Given the runtime contract PR03
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR04 Foreign input remains recovery-only
    Given the runtime contract PR04
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR05 Initialization identity survives reopen
    Given the runtime contract PR05
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR06 Roots and global history constraints are protected
    Given the runtime contract PR06
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR07 Invalid and late frames cannot replace a context
    Given the runtime contract PR07
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR08 Date roles limits and legacy ownership are coherent
    Given the runtime contract PR08
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR09 Browser adoption uses the authoritative SQL core
    Given the runtime contract PR09
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR10 Topics and task completion commit as one operation
    Given the runtime contract PR10
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR11 Failed persistence retains facts history and queue
    Given the runtime contract PR11
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR12 Old ACK and storage failure retain latest text
    Given the runtime contract PR12
    When its real authoritative checks execute
    Then all selected runtime assertions pass

  Scenario: PR13 Stale unlink preserves a newly added association
    Given the runtime contract PR13
    When its real authoritative checks execute
    Then all selected runtime assertions pass
