# remote-semantic-api Specification

## ADDED Requirements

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