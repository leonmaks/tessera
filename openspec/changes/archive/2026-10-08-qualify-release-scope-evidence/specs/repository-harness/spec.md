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

### Requirement: Cross-shell acceptance keeps its compared intents and their difficulty
The cross-shell acceptance SHALL drive both shells through the block-editing affordances the product actually
ships, and SHALL compare a non-trivial block tree, so that retargeting a driver onto a changed surface cannot
quietly reduce what the acceptance proves.

#### Scenario: Compared snapshot is non-trivial
- **GIVEN** the acceptance has finished its steps in both shells
- **WHEN** it compares the normalized snapshots
- **THEN** each snapshot SHALL contain at least two blocks, at least one block nested below another, and one
  block that was moved onto a different page
- **AND** the comparison SHALL be full-state equality rather than containment or a subset check

#### Scenario: Driver follows the shipped editing contract
- **GIVEN** blocks that are activated by click and committed with `Ctrl+Enter`, where an unmodified `Enter`
  adds a line inside the same block
- **WHEN** the acceptance performs its editing intent in either shell
- **THEN** it SHALL use those shipped affordances, including an edit at an interior caret position
- **AND** it SHALL NOT assert or emulate a keyboard contract the product does not provide
