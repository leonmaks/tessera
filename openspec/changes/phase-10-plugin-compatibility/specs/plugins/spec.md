## ADDED Requirements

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