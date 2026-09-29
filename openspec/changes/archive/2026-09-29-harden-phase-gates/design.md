# Design

## Context

The `phase-quality-gates` bootstrap change introduced the executable gate and its evidence format. Its independent POST review (retained in that change's archived evidence) accepted the change content but recorded deferred findings. This change implements those findings. Separately, the standing review policy made this change unreachable: the CONTROL phase required a tier-4 `STRONGER_EXTERNAL_REVIEW_REQUIRED` reviewer that does not exist on this host, so two fresh PRE reviews failed solely on reviewer-tier grounds. The operator explicitly approved relaxing the review policy to a single-model (DeepSeek tier 3) fresh read-only reviewer for all phases and CONTROL (`evidence/operator-self-review-decision-2026-09-29.md`). This change implements the policy change together with the hardening. It is process-control work only; no product capability changes.

## Goals / Non-Goals

**Goals:**

- Close both behavioral holes: empty fingerprint maps and silent Git failure.
- Remove the dead code path flagged by review.
- Make the human-readable playbook agree with the fields and model tiers the gate actually enforces.
- Document the intentional non-validation of free-form report fields instead of leaving it implicit.
- Cover the previously untested spec scenarios with unit and BDD contracts.
- Change the review policy so a single model (DeepSeek tier 3) may both implement and validate a phase in a fresh read-only context, removing the unreachable tier-4 wall.

**Non-Goals:**

- No retroactive PRE/POST reports for the bootstrap change, no alternative archival paths in the gate script.
- No new gate modes; `--audit`, `--pre` and `--post` keep their semantics and single `GATE_STATUS` result contract.
- No reworking of OpenSpec tooling or spec-sync behavior.
- No weakening of every other gate safeguard (non-empty fingerprint map, fail-closed Git probe, `fresh-read-only` context, OpenSpec Verify, machine gate, parity, postconditions).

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

### Single-model (self-review) policy

The review policy previously required a distinct reviewer (`reviewerModel !== implementationModel`) at a tier decided per-phase, with the CONTROL phase and several product phases requiring tier-4 `STRONGER_EXTERNAL_REVIEW_REQUIRED`. That tier-4 reviewer does not exist on this host, which made the CONTROL change unreachable: an honest review session on the same model stack cannot issue PASS without falsifying its identity, and the machine gate enforces `MODEL_SWITCH_REQUIRED`. The operator approved a policy change (recorded verbatim in `evidence/operator-self-review-decision-2026-09-29.md`):

- `PHASE_POLICY[*].review` SHALL be `DEEPSEEK` (tier 3) for all phases and CONTROL.
- `validateReview` SHALL NOT reject `reviewerModel === implementationModel`; self-review in a fresh read-only context is permitted.
- The tier-4 requirement and `STRONGER_EXTERNAL_REVIEW_REQUIRED` as a hard gate check are removed. `STRONGER` remains in the `MODELS` registry so legacy control records and evidence still parse and tier correctly.
- All other review safeguards stay: `reviewerContext: "fresh-read-only"`, non-empty `reviewedArtifacts`, `gateStatus: PASS`, OpenSpec Verify, machine gate, parity, `verification` commands, `postconditions`, per-report model/`reviewSession`/`implementationModel` recording.

This preserves the "control through autonomy" intent: phases execute and validate on one model stack, but validation still requires a fresh read-only context, honest identity recording, and fingerprinted evidence.

### Test coverage

Unit fixtures cover the two new requirements (empty-map rejection, Git-probe failure) plus the scenario areas named in the POST review: scope drift, `MODEL_SWITCH_REQUIRED`, POST-field failure branches, premature advancement. Architecture bypass remains covered by `check:boundaries` contract wiring and is asserted there rather than duplicated.

## Risks / Trade-offs

- [Risk] Tightening validation could reject legitimate minimal reviews. → Requiring one fingerprinted artifact is the documented minimum since the capability was introduced; no known report relies on an empty map.
- [Risk] The Git probe adds a new failure mode for exotic checkouts. → Failing closed is the agreed direction for scope enforcement; `HANDOFF_REQUIRED` repositories never reach the probe.
- [Risk] Allowing self-review weakens independence and the evidence value of a second opinion. → Accepted explicitly by operator decision (`evidence/operator-self-review-decision-2026-09-29.md`) because no genuinely distinct model is available on this host. Mitigation: every other safeguard is retained (`fresh-read-only` context, honest identity, fingerprinted non-empty artifacts, machine gate that recomputes hashes). A distinct reviewer remains possible and, when later available, may be re-enabled by a mechanical edit of the same files.

## Migration Plan

1. Extend the gate script and its unit/BDD contracts per the decisions above (including the single-model review policy).
2. Align the playbook documentation (`AGENTS.md`, `docs/PHASE-QUALITY-GATES.md`, `docs/workflow-models.md`).
3. Run strict OpenSpec validation, boundaries, typecheck, focused and full verification.
4. A fresh read-only PRE review (same-model DeepSeek tier 3 under the new policy) precedes implementation; a fresh read-only POST review precedes archive, per the updated policy.

Rollback reverts the script, tests and docs edits; evidence formats of other changes are untouched. Reverting the policy change restores the distinct-tier-4-reviewer requirement.
