# desktop-cli-runtime Specification

## Purpose
Provide a local, graph-bound desktop and CLI control plane that preserves single-writer ownership and exposes only semantic graph operations.

## Requirements

### Requirement: Graph daemon lifecycle is exclusive and recoverable
The local runtime SHALL lock one graph to one live writer, report health, recover stale lock ownership, and permit orderly shutdown.

#### Scenario: Concurrent startup
- **GIVEN** a healthy daemon owns a graph
- **WHEN** another local client starts it
- **THEN** it SHALL reuse the healthy daemon and SHALL NOT create another writer

#### Scenario: Stale owner
- **GIVEN** a lock references an unhealthy daemon
- **WHEN** a local client starts the graph
- **THEN** it SHALL replace the stale ownership safely

### Requirement: Local routes use semantic operations
The daemon SHALL expose health, invoke, events and shutdown routes and SHALL reject raw graph datom mutations.

#### Scenario: Semantic invoke
- **WHEN** a client invokes a supported semantic command
- **THEN** the daemon SHALL delegate it through the graph command port

### Requirement: Backup is SQLite-consistent
The daemon SHALL create a backup through an injected SQLite-consistent snapshot capability.

#### Scenario: Backup restore
- **WHEN** a live graph backup is requested
- **THEN** the snapshot capability SHALL produce a restorable graph backup

### Requirement: Local runtime exposes a bounded server list
The local runtime SHALL expose a server-list surface through which a client can enumerate the graph-bound daemons it currently owns, without granting graph-mutation capability.

#### Scenario: Client lists local servers
- **GIVEN** a local runtime that owns one or more graph-bound daemons
- **WHEN** a client requests the server list
- **THEN** the runtime SHALL return the owned daemons' identities and SHALL NOT expose a raw database handle or a raw-write capability

### Requirement: Control routes expose health, events and shutdown
The local control plane SHALL expose health, events and shutdown routes in addition to the semantic invoke route, each on the bearer-authenticated transport, and SHALL reject raw graph datom mutations.

#### Scenario: Client checks daemon health
- **WHEN** a client issues a health request to a graph-bound daemon
- **THEN** the daemon SHALL report its live health over the authenticated route without exposing graph-mutation capability

#### Scenario: Client subscribes to daemon events
- **GIVEN** a client subscribed to a daemon's event stream
- **WHEN** the daemon delivers a committed render delta
- **THEN** the client SHALL receive the event with its revision and operation context

#### Scenario: Client shuts a daemon down
- **WHEN** a client requests shutdown of a graph-bound daemon it owns
- **THEN** the daemon SHALL release its ownership and SHALL NOT continue to hold the graph lock

### Requirement: CLI client talks only to semantic and control routes
A CLI client SHALL operate against the daemon's semantic and control routes (invoke, health, shutdown, backup) and SHALL NOT be able to issue raw graph datom mutations or receive a raw database handle.

#### Scenario: CLI invokes a semantic command
- **WHEN** the CLI invokes a supported semantic command against the daemon
- **THEN** the command SHALL be delegated through the graph command port and the CLI SHALL NOT receive a raw database handle
- **AND** a raw graph datom mutation SHALL be rejected

#### Scenario: CLI requests a backup
- **WHEN** the CLI requests a backup from the daemon
- **THEN** the daemon SHALL produce a SQLite-consistent snapshot through its backup port

### Requirement: Backup restore is end-to-end
A backup taken by the daemon SHALL be restoreable by a client through the runtime, preserving the committed graph revision and facts.

#### Scenario: CLI restores a daemon backup
- **GIVEN** a live daemon backup snapshot exists
- **WHEN** a client restores it through the runtime
- **THEN** the graph SHALL be restored to that snapshot, preserving committed revision and facts
