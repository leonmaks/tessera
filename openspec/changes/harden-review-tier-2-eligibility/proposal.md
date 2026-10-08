# Proposal

## Why

Since 2026-09-29 the review policy requires every PRE/POST reviewer to honestly self-attest to at least
the DeepSeek tier-3 class (`PHASE_POLICY[*].review = DEEPSEEK`, all phases and CONTROL). On this host
that identity does not resolve: two independent fresh read-only PRE reviews for
`fix-rich-save-boundary-and-layout` on 2026-10-08 both returned a verdict whose reviewer honestly
self-attested **below** tier 3 (Qwen class, tier 2), so neither PASS could be booked as gate evidence
(`modelTier(reviewerModel) >= modelTier(REVIEW_MODEL)` failed). Per the contract the reports were
preserved verbatim and not re-labelled; see
`openspec/changes/fix-rich-save-boundary-and-layout/evidence/pre-review-attempts-2026-10-08.md`.

This makes the standing tier-3 review requirement unreachable on this host in the same way the tier-4
`STRONGER_EXTERNAL_REVIEW_REQUIRED` requirement was unreachable on 2026-09-29. The operator has now
explicitly directed the same fix: a permanent policy change, not a waiver, lowering the review requirement
to the honestly available tier-2 (Qwen) class, for all phases and CONTROL («Объём правки: Глобально, все
фазы»). The operator decision is recorded in
`evidence/operator-review-tier-decision-2026-10-08.md`.

Lowering the control-record `REVIEW_MODEL` alone is insufficient: `validateControl` enforces
`modelTier(REVIEW_MODEL) >= MODELS[policy.review].tier`, and `policy.review` (tier 3) still gates the
control value. The gate script must be edited.

## What Changes

- Change `PHASE_POLICY[*].review` and `PHASE_POLICY.CONTROL.review` from `DEEPSEEK` (tier 3) to `QWEN`
  (tier 2) in `scripts/phase-quality-gate.mjs`, so the binding review requirement matches the genuinely
  available reviewer class on this host.
- Keep every fail-closed review mechanic intact and unchanged: non-empty `reviewedArtifacts` fingerprint
  map, fail-closed Git probe, mandatory `fresh-read-only` reviewer context, `gateStatus: PASS`, OpenSpec
  Verify (POST), machine audit, parity, verification commands and postconditions. `validateReview` still
  requires `modelTier(reviewerModel) >= modelTier(REVIEW_MODEL)`; only the class that passes is now the
  honestly available tier 2.
- Update the `phase-quality-gates` main spec MODIFIED delta and the unit/BDD coverage to reflect tier-2
  (Qwen) eligibility.
- Adjust the `phase-quality-gates` spec requirement "A single model stack may validate its own phase in a
  fresh read-only context" so `PHASE_POLICY[*].review` SHALL be the honestly available class of the host,
  currently Qwen tier 2, rather than a hardcoded DeepSeek tier 3.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `phase-quality-gates`: the fresh read-only reviewer requirement loweres from tier-3 (DeepSeek) to the
  honestly available tier-2 (Qwen) class, for all phases and CONTROL, until a honestly self-attesting
  stronger reviewer is available on this host. Process/policy change only; no product runtime behavior
  changes.

## Impact

Affects `scripts/phase-quality-gate.mjs`, its Vitest unit coverage, the `@phase-quality-gates` BDD
feature/steps, and the `phase-quality-gates` main spec. No graph write path, no dependency change, no
persistence migration. Rollback reverts `PHASE_POLICY[*].review` (and CONTROL) back to `DEEPSEEK`, a
mechanical edit of the same files.

## Risks

Lowering the review class is a real reduction in review strength relative to the 2026-09-29 policy. The
mitigation is that the fail-closed mechanics and the honest-identity rule are unchanged, and that the
tier-2 requirement is only a floor: a stronger reviewer (tier 3, and tier 4 once a
`STRONGER_EXTERNAL_REVIEW_REQUIRED` reviewer exists) remains eligible because `modelTier` comparisons are
`>=`. Review strength on this host is bounded by what the host can honestly attest; the operator accepted
this bound for all phases and CONTROL.