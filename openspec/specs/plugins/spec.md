# Plugin Compatibility Specification

## Purpose

Define the targeted Logseq plugin-facing capability facade.

## Requirements

### Requirement: Plugins use capability APIs
Plugins SHALL mutate graph data through Editor/domain capability APIs, not raw SQLite writes.

#### Scenario: Plugin updates a block
- **WHEN** a plugin updates a block through the Editor facade
- **THEN** the update SHALL execute through the same semantic command path as first-party clients
- **AND** the plugin SHALL NOT receive a raw SQLite write capability

### Requirement: DB query APIs are available
The targeted facade SHALL include simple query, custom query and Datalog-compatible query calls.

#### Scenario: Targeted query calls
- **GIVEN** a plugin using the targeted facade
- **WHEN** it invokes a supported simple, custom or Datalog query
- **THEN** the corresponding query capability SHALL be available

### Requirement: Change events include transaction context
A graph change event SHALL provide changed entities plus transaction data/metadata sufficient for a plugin to react once to a semantic operation.

#### Scenario: Plugin observes one semantic operation
- **GIVEN** one block edit also changes derived references
- **WHEN** the operation commits
- **THEN** the plugin change event SHALL expose transaction context that groups those effects as one operation

### Requirement: Commands are registrable
Plugins SHALL be able to register executable commands and targeted placements supported by the compatibility level.

#### Scenario: Registered command
- **GIVEN** a plugin command registered at a supported placement
- **WHEN** that command is invoked
- **THEN** its registered executable action SHALL run

### Requirement: Plugin command registration is deterministic
The host SHALL reject duplicate plugin command identifiers and SHALL execute only the registered command action.

#### Scenario: Duplicate registration
- **GIVEN** a plugin command identifier is registered
- **WHEN** another plugin registers the same identifier
- **THEN** registration SHALL fail without replacing the original action

### Requirement: Plugin command parity fixtures are validated
The compatibility harness SHALL validate plugin command identifier and arguments before candidate and reference providers execute the fixture.

#### Scenario: Command parity fixture
- **GIVEN** a plugin command parity fixture with an identifier and arguments
- **WHEN** it runs against candidate and reference providers
- **THEN** both providers SHALL receive the same validated semantic command

### Requirement: Plugin failures are isolated
An exception in a plugin event handler SHALL NOT corrupt or roll back an already committed graph transaction.

#### Scenario: Handler throws after commit
- **GIVEN** a committed graph transaction
- **WHEN** a plugin event handler throws
- **THEN** the transaction SHALL remain committed and uncorrupted

### Requirement: App facade provides graph-level state and reactions
The plugin surface SHALL expose an App facade through which a plugin can query graph-level state and register reactions, using only semantic query capability and committed change events, with no raw SQLite or graph-write capability.

#### Scenario: Plugin queries graph state through App
- **GIVEN** a plugin using the App facade
- **WHEN** it invokes a supported App query
- **THEN** the query SHALL be served from the authoritative graph, and the plugin SHALL NOT receive a raw database handle

#### Scenario: Plugin reacts to graph change through App
- **GIVEN** a committed graph operation
- **WHEN** the App facade delivers the change to a registered App reaction
- **THEN** the reaction SHALL see the same committed transaction context (one operationId, monotonic revision) with no way to write graph state

### Requirement: Plugin UI slots are a separate host concern
The plugin host SHALL provide a bounded UI-slot registry that lets a plugin mount and unmount named UI, rendered exclusively from immutable graph snapshots and revision-aware deltas, and SHALL neither expose a database handle nor give the mounted UI graph authority.

#### Scenario: Plugin mounts a named UI slot
- **GIVEN** a plugin UI component registered under a named slot
- **WHEN** the host receives an immutable snapshot or delta for that slot
- **THEN** the host renders the mounted component from that snapshot only, and the component SHALL NOT own or mutate graph state

#### Scenario: Duplicate UI-slot mount is rejected deterministically
- **GIVEN** a plugin already mounted UI under a slot name
- **WHEN** another mount requests the same slot name
- **THEN** the host SHALL fail the mount deterministically without replacing the original mounted UI

#### Scenario: Plugin unmounts a UI slot
- **GIVEN** a mounted plugin UI slot
- **WHEN** the plugin unmounts it
- **THEN** the host SHALL stop rendering that slot and release any bound listener without affecting committed graph transactions
