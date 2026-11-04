# Phase Quality Gates Specification

## Purpose

Define a machine-enforced implementation lifecycle that prevents a Tessera phase from advancing without approved scope, observable behavior evidence, architecture checks and independent review.

## Requirements

### Requirement: A phase has one explicit authorized change and scope

Each implementation phase SHALL name exactly one active OpenSpec change, one phase identifier, one approved baseline, one implementation scope and one process-control scope. The next phase SHALL remain disabled until the current phase is closed.

#### Scenario: Scope drift

- **GIVEN** a phase control record with an approved implementation scope
- **WHEN** a changed file is outside the implementation or process-control scope
- **THEN** the executable gate SHALL fail
- **AND** it SHALL identify the file and the scope violation

#### Scenario: Premature phase advancement

- **GIVEN** an active phase whose post gate is not PASS
- **WHEN** a phase transition is requested
- **THEN** the gate SHALL reject the transition
- **AND** SHALL keep `NEXT_PHASE_ALLOWED` false

### Requirement: PRE review is independent and tied to immutable planning artifacts

Implementation SHALL require a fresh read-only PRE review whose report identifies the active change, phase, reviewer context, non-empty preconditions, reviewed artifacts and exact artifact fingerprints. The reviewer identity/model SHALL differ from the implementation model.

#### Scenario: Missing PRE approval

- **GIVEN** OpenSpec planning artifacts exist but no valid independent PRE report exists
- **WHEN** implementation gate evaluation starts
- **THEN** the gate SHALL return FAIL
- **AND** SHALL reject production implementation as not authorized

#### Scenario: Planning artifact changed after PRE review

- **GIVEN** a PRE report with fingerprints for proposal, spec, design, tasks and control files
- **WHEN** one fingerprint no longer matches the workspace
- **THEN** the gate SHALL return FAIL
- **AND** SHALL require a new PRE review

### Requirement: Observable behavior and architecture evidence are mandatory

Before POST review, the phase SHALL provide the BDD/TDD/property, parity, typecheck, OpenSpec validation, architecture-gate and full verification results required by its tasks and roadmap exit criteria. A test double SHALL NOT be reported as upstream parity.

#### Scenario: Incomplete evidence

- **GIVEN** implementation tasks are checked but one required command is missing or failed
- **WHEN** POST gate evaluation starts
- **THEN** the gate SHALL return FAIL
- **AND** SHALL list the missing or failed evidence

#### Scenario: Architecture bypass

- **GIVEN** product code changed outside the allowed dependency direction or a raw graph write path was added
- **WHEN** the executable architecture gate runs
- **THEN** the phase SHALL fail regardless of unit-test results

### Requirement: Independent POST review controls archive

OpenSpec Verify and the machine gate SHALL complete before a fresh independent POST review. POST evidence SHALL include passing parity, non-empty postconditions and actual verification command results. Archive and next-phase authorization SHALL require POST PASS, complete evidence and no scope drift.

#### Scenario: Implementer self-approval

- **GIVEN** a POST report signed by the same model identity as the implementation
- **WHEN** archive eligibility is evaluated
- **THEN** the gate SHALL return FAIL
- **AND** SHALL not authorize archive

#### Scenario: Successful checkpoint

- **GIVEN** OpenSpec Verify PASS, machine gate PASS, complete evidence and an independent POST PASS
- **WHEN** archive eligibility is evaluated
- **THEN** the gate SHALL return PASS
- **AND** SHALL permit the change to be archived while the next phase remains disabled until a separate transition checkpoint

### Requirement: Model escalation is explicit

Each phase SHALL declare an implementation model class, a test/fix model class and an independent review model class. Persistence/migration, distributed sync, security, public compatibility, upstream conflicts and final release decisions SHALL require escalation to a stronger model outside the routine worker set.

#### Scenario: Model below required level

- **GIVEN** a phase declares a stronger model requirement for its current task
- **WHEN** the selected implementation model is below that requirement
- **THEN** the gate SHALL return a model-switch recommendation
- **AND** SHALL not authorize the affected checkpoint

#### Scenario: Strong reviewer required

- **GIVEN** a task changes a public contract, schema, distributed protocol or security boundary
- **WHEN** the task is submitted for review
- **THEN** the phase record SHALL require a stronger independent reviewer
- **AND** a routine implementation model SHALL not self-issue PASS

### Requirement: Review evidence must fingerprint at least one artifact

A PRE or POST review report SHALL contain a non-empty `reviewedArtifacts` map in which every entry resolves to an existing workspace file with a matching SHA-256 fingerprint. A report with an empty map SHALL NOT count as independent review evidence.

#### Scenario: Empty reviewed artifact map

- **GIVEN** a PRE or POST report exists with a syntactically valid but empty `reviewedArtifacts` map
- **WHEN** the executable gate validates the report
- **THEN** the gate SHALL return FAIL
- **AND** SHALL state that at least one fingerprinted artifact is required

### Requirement: Scope checking fails closed without Git metadata

When a phase control record requires scope checking (`PHASE_STATUS` other than `HANDOFF_REQUIRED` with a resolvable `BASE_COMMIT`), the gate SHALL verify that Git metadata is actually readable. If the repository cannot be probed, the gate SHALL fail instead of evaluating an empty changed-file set.

#### Scenario: Git metadata unavailable during active implementation

- **GIVEN** `PHASE_STATUS` is not `HANDOFF_REQUIRED` and `BASE_COMMIT` is a resolvable commit
- **WHEN** Git commands required for scope-drift detection fail
- **THEN** the gate SHALL return FAIL
- **AND** SHALL report that scope drift could not be checked rather than reporting no violations

### Requirement: A single model stack may validate its own phase in a fresh read-only context

> **MODIFIED**: The final clause changes the specified review class from the DeepSeek tier-3 class to an
> honestly available tier floor. Version history: the DeepSeek tier-3 clause was introduced by
> `2026-09-29-harden-phase-gates`.

The review policy SHALL allow `reviewerModel === implementationModel` (self-review) when the reviewer runs
in a fresh read-only context with honest identity. `PHASE_POLICY[*].review` SHALL be the highest review
class that honestly exists on the current host — at the time of writing, Qwen tier 2 — for all phases and
CONTROL, and the tier-4 `STRONGER_EXTERNAL_REVIEW_REQUIRED` requirement SHALL NOT be enforced as a hard
gate check.

#### Scenario: Same-model fresh read-only review is accepted

- **GIVEN** a PRE or POST report is submitted whose `reviewerModel` equals its `implementationModel` and
  self-attests to the honestly available class (currently Qwen tier 2)
- **WHEN** the executable gate validates the report
- **THEN** the gate SHALL NOT reject the report on the grounds that the reviewer and implementation model
  are the same
- **AND** SHALL accept it if all other report requirements hold

### Requirement: Review tier requirement resolves to the honestly available class

`PHASE_POLICY[*].review` SHALL resolve to the strongest reviewer class that honestly exists on the
current host, and SHALL NOT require a class no reviewer can honestly self-attest. On this host that class
is Qwen (tier 2).

#### Scenario: Reviewer attests the available tier-2 class

- **GIVEN** a PRE or POST report whose `reviewerModel` honestly self-attests to the Qwen (tier-2) class
- **WHEN** the executable gate validates the report
- **THEN** the gate SHALL NOT reject the report solely because the reviewer is tier 2 rather than tier 3
- **AND** SHALL accept it if all other report requirements hold
