# Spec Delta

## ADDED Requirements

### Requirement: Cross-shell acceptance resolves its browser engine explicitly
The cross-shell desktop-versus-web editing acceptance SHALL select its web engine from an explicit
host-declared channel setting before launch, with a documented default, so that it runs on a host where no
bundled browser engine has ever been downloaded. When no engine can be launched, the acceptance SHALL report
a failure that names the missing engine, and SHALL NOT report the run as passed, skipped or expected-failure.

#### Scenario: Host without a bundled engine
- **GIVEN** a host with no downloaded browser engine and a declared system channel
- **WHEN** the cross-shell acceptance runs
- **THEN** both shells SHALL launch on the declared engine
- **AND** the acceptance SHALL compare the two shells' editing, history, movement, search, collapse and
  export results as usual

#### Scenario: No engine is resolvable
- **GIVEN** a host where neither the default nor the declared channel can launch an engine
- **WHEN** the cross-shell acceptance runs
- **THEN** the run SHALL fail and name the engine it could not launch
- **AND** it SHALL NOT be recorded as passed, skipped or expected-failure

#### Scenario: Operator selects another engine
- **GIVEN** the host-declared channel setting names a different installed engine
- **WHEN** the cross-shell acceptance runs
- **THEN** that engine SHALL be used
- **AND** no test source SHALL need to be edited to select it
