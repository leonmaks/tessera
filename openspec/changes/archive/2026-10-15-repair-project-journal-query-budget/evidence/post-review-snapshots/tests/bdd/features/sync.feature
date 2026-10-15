@phase-12 @sync
Feature: Ordered synchronization

  Scenario: Reject stale transaction batch
    Given server transaction position is 12
    When client submits a transaction batch with t-before 10
    Then the server rejects the batch as stale
    And the response reports current position 12

  Scenario: Presence is not durable graph state
    Given a user starts editing block "B"
    When a presence update is broadcast
    Then no graph transaction is committed for the presence update

  Scenario: A stale writer rebases before retry
    Given server transaction position is 12
    When the client rebases an uncommitted prefix of 2 transactions
    Then the rebased batch targets the server position 12
    And the server accepts the rebased batch

  Scenario: A partially applied batch reports partial success
    Given a large batch is applied up to a bounded server capacity
    When only the accepted prefix is committed
    Then the server reports a partial result with the applied prefix

  Scenario: A snapshot checksum reconciles independent replicas
    Given two servers apply the same ordered transactions
    When their snapshots are compared
    Then their normalized checksums match and their server positions agree