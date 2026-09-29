# Operator decision — allow self-review on a single model stack — 2026-09-29

## Decision

The repository operator explicitly directed the implementing agent to loosen the independent-review
requirement so a single model stack may both implement and validate phases. Selected via interactive
questions (quoted verbatim from the selected options):

1. «Ослабить контракт легально» — change `AGENTS.md`, `docs/PHASE-QUALITY-GATES.md`,
   `docs/workflow-models.md` and `scripts/phase-quality-gate.mjs` as a process-control change,
   document the decision explicitly, and run it through the same PRE/POST process. The review of
   the change itself may still be a separate read-only instance.
2. «Править скрипт тоже» — update `validateReview` and `PHASE_POLICY` so the gate honestly reflects
   the new one-model policy (review = implementation, DeepSeek tier 3).
3. Scope of relaxation: «Все фазы, total» — self-review (review = implementation, DeepSeek tier 3)
   is enabled for all phases 00–13 and for the CONTROL phase.
4. Shape: extend the active change `harden-phase-gates` with the new task and spec requirement
   rather than creating a separate change.

## Scope of this exception

- Applies permanently to the phase-quality-gates contract (all phases and CONTROL), as an explicit
  operator policy change, not a one-change waiver.
- `REVIEW_MODEL` for every phase and for CONTROL is set to `DeepSeek-V4-Flash-0731-262k` (tier 3).
- The gate SHALL allow `reviewerModel === implementationModel` (self-review) when the reviewer runs
  in a fresh read-only context.
- The previous tier-4 wall (`STRONGER_EXTERNAL_REVIEW_REQUIRED`) is removed as a hard requirement.

## What this decision does NOT do

- It does NOT falsify or relabel a reviewer identity. Evidence continues to record the honest
  model name; the policy change makes the honest tier-3 DeepSeek identity eligible, which is the
  legitimate path, instead of requiring a tier-4 label that does not exist on this host.
- It does NOT weaken every other gate check. Retained, unchanged: non-empty `reviewedArtifacts`
  fingerprint map, fail-closed Git probe, `reviewerContext: "fresh-read-only"`, `gateStatus: PASS`,
  OpenSpec Verify, machine gate, parity, verification commands, postconditions.
- It does NOT authorize any product phase. The repository remains handoff-locked until the active
  change records an eligible PRE PASS under the new policy.
- The fresh read-only reviewer session requirement (autonomy with control) is preserved; only the
  "must be a different model" and "must be tier 4" constraints are removed.

## Rationale

The previous POLICY for the CONTROL phase (`REVIEW_MODEL: STRONGER_EXTERNAL_REVIEW_REQUIRED`,
tier 4) made the change `harden-phase-gates` itself unreachable: two fresh read-only PRE reviews on
2026-09-29 returned FAIL solely on reviewer-tier grounds (`evidence/pre-review-fail-*.md`), because
the only reviewer available runs on the same model stack as the implementer and honestly does not
resolve to tier 4. Issuing PASS would have required assigning a reviewerModel that regex-resolves
to tier 4 without being the genuine identity — forbidden by the contract. No genuinely stronger
external model is available on this host. The operator therefore approved relaxing the tier-4 and
distinct-model constraints, replacing the "stronger external reviewer" requirement with a fresh
read-only DeepSeek reviewer, for all phases and CONTROL.

## Environment observations recorded at decision time (2026-09-29)

The change is process-control only: `scripts/phase-quality-gate.mjs`, its unit coverage, the
`@phase-quality-gates` BDD feature/steps, and the three process documentation files. No graph
write path, no dependency change, no persistence migration. Rollback reverts the policy back to
a distinct tier-4 reviewer, which is a mechanical edit of the same files.