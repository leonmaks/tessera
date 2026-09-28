# Design

## Context

The `phase-quality-gates` bootstrap change introduced the executable gate and its evidence format. Its independent POST review (retained in that change's archived evidence) accepted the change content but recorded deferred findings. This change implements those findings. It is process-control work only; no product capability changes.

## Goals / Non-Goals

**Goals:**

- Close both behavioral holes: empty fingerprint maps and silent Git failure.
- Remove the dead code path flagged by review.
- Make the human-readable playbook agree with the fields and model tiers the gate actually enforces.
- Document the intentional non-validation of free-form report fields instead of leaving it implicit.
- Cover the previously untested spec scenarios with unit and BDD contracts.

**Non-Goals:**

- No relaxation of review-tier policy, no retroactive PRE/POST reports for the bootstrap change, no alternative archival paths in the gate script.
- No new gate modes; `--audit`, `--pre` and `--post` keep their semantics and single `GATE_STATUS` result contract.
- No reworking of OpenSpec tooling or spec-sync behavior.

## Decisions

### Non-empty reviewedArtifacts

`validateReview` currently accepts any plain object, including `{}`, as `reviewedArtifacts`. The map is the anti-tamper core of the evidence format: an empty map proves nothing was actually inspected. The validator SHALL require at least one entry. Existing valid reports all fingerprint artifacts, so this is a pure tightening.

### Fail-closed Git probe

`changedFiles()` catches every Git error and returns an empty list, so an unreadable repository silently turns into "no scope violations". Before scope checks run, the gate SHALL probe the repository (`git rev-parse --is-inside-work-tree`) and the base commit (`git cat-file -e <base>^{commit}`); any failure produces a finding and `GATE_STATUS: FAIL`. The empty-list catch remains only for genuinely empty result sets.

### Free-form report fields stay unvalidated

`archiveBlockers` and similar narrative fields are review prose, not machine assertions. Validating their shape would couple the gate to report style. The design of record becomes: fields outside the validated set are ignored. This resolves the finding without adding brittleness.

### Documentation alignment

- Add `ARCHIVE_ALLOWED` to the required-field list in `docs/PHASE-QUALITY-GATES.md` (the gate already requires it).
- State `Qwen3.8-Flash-Next-262k` as the test/fix worker for phases 06 and 11 in the phase matrix, matching `PHASE_POLICY` tier 2; the current `GLM/Qwen` wording does not pin a level.
- Add an ordering rule to the review-reports section: produce final gate evidence before changing `docs/phase-control/CURRENT_PHASE.md` status, or regenerate fingerprints afterwards, so archived POST reports do not carry stale control-record hashes.

### Dead code removal

`evidenceFiles()` references `readdirSync` without importing it and has no callers. Remove the function entirely rather than repairing it.

### Test coverage

Unit fixtures cover the two new requirements (empty-map rejection, Git-probe failure) plus the scenario areas named in the POST review: scope drift, `MODEL_SWITCH_REQUIRED`, POST-field failure branches, premature advancement. Architecture bypass remains covered by `check:boundaries` contract wiring and is asserted there rather than duplicated.

## Risks / Trade-offs

- [Risk] Tightening validation could reject legitimate minimal reviews. → Requiring one fingerprinted artifact is the documented minimum since the capability was introduced; no known report relies on an empty map.
- [Risk] The Git probe adds a new failure mode for exotic checkouts. → Failing closed is the agreed direction for scope enforcement; `HANDOFF_REQUIRED` repositories never reach the probe.

## Migration Plan

1. Extend the gate script and its unit/BDD contracts per the decisions above.
2. Align the playbook documentation.
3. Run strict OpenSpec validation, boundaries, typecheck, focused and full verification.
4. Independent PRE review precedes implementation; independent POST review precedes archive, per the standing policy.

Rollback reverts the script, tests and docs edits; evidence formats of other changes are untouched.
