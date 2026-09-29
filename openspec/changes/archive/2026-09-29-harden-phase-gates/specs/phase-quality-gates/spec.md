# Spec Delta

## Purpose

Harden the machine-enforced phase gate so that review evidence cannot be validated while empty and scope-drift detection cannot silently pass when Git metadata is unavailable. Additionally, change the review policy so a single model stack may both implement and validate a phase in a fresh read-only context.

## ADDED Requirements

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

The review policy SHALL allow `reviewerModel === implementationModel` (self-review) when the reviewer runs in a fresh read-only context with honest identity. `PHASE_POLICY[*].review` SHALL be the DeepSeek tier-3 class for all phases and CONTROL, and the tier-4 `STRONGER_EXTERNAL_REVIEW_REQUIRED` requirement SHALL NOT be enforced as a hard gate check.

#### Scenario: Same-model fresh read-only review is accepted

- **GIVEN** a PRE or POST report is submitted whose `reviewerModel` equals its `implementationModel` and is a tier-3 (DeepSeek) model
- **WHEN** the executable gate validates the report
- **THEN** the gate SHALL NOT reject the report on the grounds that the reviewer and implementation model are the same
- **AND** SHALL accept it if all other report requirements hold
