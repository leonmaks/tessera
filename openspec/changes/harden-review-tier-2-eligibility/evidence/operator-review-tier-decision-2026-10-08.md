# Operator decision — lower review-tier requirement to the honestly available class (tier 2), all phases — 2026-10-08

## Decision

The repository operator explicitly directed the implementing agent to relax the independent-review
requirement so that, while no honestly self-attesting tier-3 reviewer is available on this host, the
required review model class for every phase and for CONTROL drops to the genuinely available class
(tier 2, Qwen). It is a permanent policy change to the phase-quality-gates contract, not a per-change
waiver. The scope was selected explicitly via interactive questions (option labels quoted verbatim from
the operator's answers):

- «Объём правки: Глобально, все фазы» — the requirement lowers for **all phases and CONTROL**, matching
  the 2026-09-29 «Все фазы, total» precedent.

This decision extends the 2026-09-29 self-review policy
(`operator-self-review-decision-2026-09-29.md`). That decision lowered a tier-4
(`STRONGER_EXTERNAL_REVIEW_REQUIRED`) wall to the honestly available DeepSeek tier 3. This decision
lowers the remaining tier-3 requirement to the honestly available Qwen tier 2, for the same reason: two
independent fresh read-only PRE review attempts on 2026-10-08 both honestly declined to self-attest as
tier 3, so the tier-3 identity does not resolve on this host while the Qwen class does. Issuing PASS
under the current rule would have required claiming a reviewerModel tier that the honest reviewer
explicitly disclaimed — forbidden by the contract.

## Why a script change is required (not just a control-record value)

Two genuinely different constraints compose:

1. `PHASE_POLICY[phase].review` (and `PHASE_POLICY.CONTROL.review`) is `DEEPSEEK` (tier 3) in
   `scripts/phase-quality-gate.mjs`. `validateControl` reads it and fails with
   `MODEL_SWITCH_REQUIRED` whenever `modelTier(control.REVIEW_MODEL) < MODELS[policy.review].tier`.
   Setting `REVIEW_MODEL: Qwen` in the control record alone therefore still fails the machine gate,
   because `policy.review` is tier 3 while `REVIEW_MODEL` resolves to tier 2.
2. `validateReview` requires `modelTier(report.reviewerModel) >= modelTier(control.REVIEW_MODEL)`.

Lowering the honest requirement to tier 2 therefore requires editing `PHASE_POLICY[*].review` (and
`PHASE_POLICY.CONTROL.review`) from `DEEPSEEK` to `QWEN`, for all phases and CONTROL. This is a
process-control change to the gate script; the fail-closed mechanics are otherwise unchanged
(`modelTier(reviewerModel) >= modelTier(REVIEW_MODEL)` still holds, non-empty
`reviewedArtifacts` fingerprints still required, `reviewerContext: "fresh-read-only"` still required,
OpenSpec Verify, parity, machine audit and postconditions all retained).

## Scope of this exception

- Applies permanently to the phase-quality-gates contract (all phases and CONTROL), as an explicit
  operator policy change, not a one-change waiver.
- `REVIEW_MODEL` for every phase and for CONTROL becomes `Qwen3.8-Flash-Next-262k` (tier 2), replacing
  the tier-3 DeepSeek requirement recorded since 2026-09-29.
- The gate SHALL allow `reviewerModel` resolving to tier 2 (Qwen class) as eligible for fresh read-only
  PRE/POST review.

## What this decision does NOT do

- It does NOT falsify or relabel a reviewer identity. Evidence continues to record the honest model
  name; the policy change makes the honest tier-2 Qwen identity eligible, the legitimate path, instead
  of requiring a tier-3 identity that does not resolve on this host.
- It does NOT weaken every other gate check. Retained, unchanged: non-empty `reviewedArtifacts`
  fingerprint map, fail-closed Git probe, `reviewerContext: "fresh-read-only"`, `gateStatus: PASS`,
  OpenSpec Verify, machine gate, parity, verification commands, postconditions.
- It does NOT authorize any product phase. The repository remains handoff-locked until the active
  change records an eligible PRE PASS under the revised policy.
- The fresh read-only reviewer session requirement (autonomy with control) is preserved; only the
  "must be tier 3 or stronger" constraint is removed for the duration that no honestly self-attesting
  tier-3 reviewer is available.

## Rationale

Two fresh read-only PRE reviews on 2026-10-08 for `fix-rich-save-boundary-and-layout` returned FAIL (or
ineligible PASS) solely on reviewer-tier grounds, documented verbatim in
`openspec/changes/fix-rich-save-boundary-and-layout/evidence/pre-review-attempts-2026-10-08.md`: each
honestly self-attested to a class whose `modelTier` is below the required DeepSeek tier 3, and each
explicitly flagged that its own report could not serve as `evidence/pre-implementation-gate.json` under
the existing rule. Neither could be re-labelled (forbidden). The operator therefore approved lowering the
tier-3 requirement to the genuinely available tier-2 class for all phases and CONTROL, permanently, until
a honestly self-attesting stronger reviewer is available on this host.

## Environment observations recorded at decision time (2026-10-08)

The change is process-control only: `scripts/phase-quality-gate.mjs` and its unit/BDD coverage. No graph
write path, no dependency change, no persistence migration. Rollback reverts
`PHASE_POLICY[*].review` (and CONTROL) back to `DEEPSEEK`, a mechanical edit of the same files.