# Spec Delta

## ADDED Requirements

### Requirement: Release qualification is recorded per compatibility level
The project SHALL record release qualification for every compatibility level, naming the strongest evidence
kind actually executed for that level, the parity fixtures that produced it, and the exit gate that is still
open. A level whose executed evidence is weaker than upstream execution SHALL be recorded as unqualified
rather than omitted or summarised away. The record SHALL agree with the verification ledger, and no
documentation pass SHALL raise a level's recorded evidence kind above what the ledger records.

#### Scenario: Level backed only by a test double
- **GIVEN** a compatibility level whose parity fixtures executed only against a declared test double
- **WHEN** release qualification is recorded
- **THEN** the level SHALL be listed as unqualified
- **AND** its open exit gate SHALL be named
- **AND** its parity results SHALL keep `compatible: false` with `evidence: test-double`

#### Scenario: Documentation disagrees with the ledger
- **GIVEN** the verification ledger records upstream execution for a fixture of some level
- **WHEN** the release qualification record states a different evidence kind for that level
- **THEN** the record SHALL be corrected to the ledger's evidence kind
- **AND** neither document SHALL claim a stronger kind than the executed evidence supports

#### Scenario: Upstream surface cannot be executed on the host
- **GIVEN** an upstream surface that is not executable on this host, such as the pinned parser oracle
- **WHEN** release qualification is recorded
- **THEN** the affected level SHALL stay unqualified
- **AND** the record SHALL name the blocking condition and the change that carries its unblocking work
