# remote-semantic-api Specification

## Purpose
Provide a fail-closed remote boundary for authorized semantic graph operations without exposing raw graph writes.

## Requirements

### Requirement: Remote operations are scoped and semantic
The API SHALL validate a scope before dispatching a supported semantic operation and SHALL reject raw datom mutations.

#### Scenario: Unauthorized raw mutation
- **WHEN** a caller submits a raw datom mutation
- **THEN** the API SHALL reject it without invoking graph authority

### Requirement: Limits fail closed
The API SHALL reject payloads above its configured limit before dispatch.

#### Scenario: Oversized request
- **WHEN** a request exceeds the configured size limit
- **THEN** the API SHALL reject it

### Requirement: Versioned HTTP transport serves the semantic operation gate
The API SHALL expose the semantic operation gate over a versioned HTTP route that is documented by an OpenAPI contract and does not add a raw datom write endpoint.

#### Scenario: HTTP request is served and validated before graph authority
- **WHEN** a caller submits a semantic operation over HTTP at the versioned route
- **THEN** the transport SHALL decode the request, enforce the size limit, map rejections to the documented fail-closed status, and only then delegate to the semantic gate

#### Scenario: Raw mutation over HTTP is rejected
- **WHEN** a caller submits a raw datom write over HTTP
- **THEN** the transport SHALL reject it with the documented status without invoking graph authority

#### Scenario: OpenAPI contract is served and pins no raw write path
- **WHEN** a caller requests the OpenAPI document for the versioned route
- **THEN** the transport SHALL serve a machine-readable document describing the semantic operation paths and SHALL NOT advertise any raw datom mutation endpoint
