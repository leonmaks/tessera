@phase-13 @remote-api
Feature: Remote semantic API

  Scenario: Raw mutation is rejected
    Given a remote semantic API
    When a caller submits a raw mutation
    Then the remote API rejects it before dispatch

  Scenario: Oversized payload fails closed
    Given a remote semantic API with a size limit of 8 bytes
    When a caller submits a payload larger than the limit
    Then the remote API rejects it before dispatch

  Scenario: Authorization hooks gate semantic dispatch
    Given a remote semantic API with an authorization hook
    When a caller lacking permission submits a write operation
    Then the authorization hook denies the request before dispatch

  Scenario: Encrypted boundary fails closed without a verified key
    Given a remote semantic API requiring end-to-end encryption
    When a caller submits an operation without a verified encryption key
    Then the remote API rejects it before dispatch

  Scenario: Invalid operation payload is rejected by schema
    Given a remote semantic API
    When a caller submits a write operation with a malformed payload
    Then the remote API rejects it before dispatch

  Scenario: Observability records bounded metadata without secrets
    Given a remote semantic API with an observability hook
    When a caller submits a valid operation
    Then the remote API records bounded metadata without secret values