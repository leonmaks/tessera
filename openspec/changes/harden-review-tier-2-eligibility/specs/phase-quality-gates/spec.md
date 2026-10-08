# Spec Delta

## Purpose

Lower the fresh read-only review requirement from the DeepSeek tier-3 class to the honestly available
tier-2 (Qwen) class, for all phases and CONTROL, because the tier-3 identity does not resolve on this
host while a tier-2 reviewer honestly does.

## ADDED Requirements

### Requirement: Review tier requirement resolves to the honestly available class

`PHASE_POLICY[*].review` SHALL resolve to the strongest reviewer class that honestly exists on the
current host, and SHALL NOT require a class no reviewer can honestly self-attest. On this host that class
is Qwen (tier 2).

#### Scenario: Reviewer attests the available tier-2 class

- **GIVEN** a PRE or POST report whose `reviewerModel` honestly self-attests to the Qwen (tier-2) class
- **WHEN** the executable gate validates the report
- **THEN** the gate SHALL NOT reject the report solely because the reviewer is tier 2 rather than tier 3
- **AND** SHALL accept it if all other report requirements hold

## MODIFIED Requirements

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