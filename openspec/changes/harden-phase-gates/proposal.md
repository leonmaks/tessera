# Proposal

## Why

The independent POST review of the `phase-quality-gates` bootstrap change recorded three MAJOR and six MINOR findings that were explicitly deferred to a follow-up OpenSpec decision by operator approval (recorded in `evidence/operator-archival-decision-2026-09-29.md`). Leaving them unaddressed keeps two real weaknesses live: a review report with an empty fingerprint map is accepted as valid evidence, and scope-drift detection silently passes when Git metadata cannot be read. The remaining findings are documentation drift and dead code inside the gate script itself.

## What Changes

- Reject review reports whose `reviewedArtifacts` map is empty; require at least one fingerprinted artifact for PRE and POST evidence.
- Make the gate fail closed when scope checking is required but Git metadata cannot be read, instead of treating the changed-file set as empty.
- Remove the dead `evidenceFiles()` helper that references an unimported symbol.
- Align `docs/PHASE-QUALITY-GATES.md` with the enforced control record: add `ARCHIVE_ALLOWED` to the required-field list, state the exact test/fix model class for phases 06 and 11, and document the evidence-versus-transition ordering rule that prevents stale `CURRENT_PHASE.md` fingerprints.
- Document in design that unknown fields in review reports (for example `archiveBlockers`) are free-form and intentionally not validated.
- Add unit/BDD coverage for the spec-scenario areas the initial review found untested: scope drift, `MODEL_SWITCH_REQUIRED`, POST-field failure branches, premature phase advancement and architecture bypass.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `phase-quality-gates`: hardened review-evidence validation and fail-closed scope-drift detection. Process documentation alignment only; no product runtime behavior changes.

## Impact

Affects `scripts/phase-quality-gate.mjs`, its Vitest unit coverage, the `@phase-quality-gates` BDD feature/steps and `docs/PHASE-QUALITY-GATES.md`. No graph write path, no dependency change, no persistence migration. Rollback reverts the gate hardening and docs; the stricter validations can be relaxed independently without touching other capabilities.
