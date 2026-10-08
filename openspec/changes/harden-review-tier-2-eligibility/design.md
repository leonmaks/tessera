# Design

## Context

Verified facts of the gate mechanism (each confirmed by reading `scripts/phase-quality-gate.mjs` on
`3ffb016`):

1. `MODELS` (`:24-31`) defines `QWEN` (tier 2), `DEEPSEEK` (tier 3), `STRONGER` (tier 4).
   `modelTier` (`:79`) maps `qwen`→2, `deepseek`→3, `stronger|external|astra|opus|frontier`→4.
2. `PHASE_POLICY` (`:33-46`) sets `review` to `DEEPSEEK` for every phase and for CONTROL.
3. `validateControl` (`:174`) enforces `modelTier(fields.REVIEW_MODEL) < MODELS[policy.review].tier`
   ⇒ `MODEL_SWITCH_REQUIRED`. So `REVIEW_MODEL: Qwen` in the control record still fails because
   `policy.review` is tier 3.
4. `validateReview` (`:150`) enforces `modelTier(reviewerModel) >= modelTier(control.REVIEW_MODEL)`.
5. `validateReview` retains, unchanged and required: non-empty `reviewedArtifacts` fingerprint map,
   `reviewerContext: "fresh-read-only"`, `gateStatus: PASS`, `reviewSession`, `preconditions`
   (`:141-163`). POST additionally requires `openSpecVerify: PASS`, `machineGate: PASS`, non-empty
   `verification` all-PASS, `archiveAllowed: true`, `parity: PASS`, non-empty `postconditions`
   (`:163-171`).
6. Scope drift is checked by `changedFiles(BASE_COMMIT)` across commits/index/worktree/untracked against
   the two scope sections; fail-closed when Git metadata cannot be read (`probeGitRepo`, `:103-115`).

## Goals / Non-Goals

**Goals.**

- Make the binding review requirement match the genuinely available reviewer class so that an honest
  fresh read-only tier-2 (Qwen) reviewer can produce eligible PRE/POST evidence.
- Preserve every fail-closed review mechanism; the only value that changes is the class the gate
  requires `REVIEW_MODEL` (and hence the reviewer) to reach.
- Keep `STRONGER` in `MODELS` for legacy parse compatibility and so a future stronger reviewer remains
  eligible (`>=` comparisons) without another policy change.

**Non-Goals.**

- Not authorizing any product phase: this carrier is process-control only; the repository stays
  handoff-locked until an eligible PRE PASS is recorded for the active product carrier.
- Not altering product runtime behavior, dependencies, persistence or network surface.
- Not removing the fresh-read-only reviewer-session requirement; only the class floor changes.

## Decisions

### D1 — `PHASE_POLICY[*].review` → `QWEN` (tier 2), all phases and CONTROL

Change `review` from `DEEPSEEK` to `QWEN` for every phase key and for `CONTROL` in
`PHASE_POLICY`. This is the single machine change that unblocks honest tier-2 review for all phases,
matching the operator's «Глобально, все фазы» scope. `MODELS.QWEN` already exists with label
`Qwen3.8-Flash-Next-262k`, tier 2; `DEEPSEEK` and `STRONGER` are kept in `MODELS` so `modelTier`
keeps resolving for legacy reports and the control-record comment.

*Why tier 2 and not tier 3.* The operator decision and both failing PRE attempts establish that no
reviewer on this host honestly self-attests to tier 3. Requiring it is the same unreachable-wall defect
the 2026-09-29 change fixed for tier 4. Tier 2 is the highest honestly attested class available.

### D2 — Do not weaken the fail-closed review mechanics

`validateReview` and `validateControl` otherwise untouched. `modelTier(reviewerModel) >=
modelTier(REVIEW_MODEL)` remains the acceptance rule; fingerprints, fresh-read-only context,
preconditions/postconditions, OpenSpec Verify, machine audit, parity and scope drift all stay. Only the
floor class that passes lowers.

### D3 — Document the change in the `phase-quality-gates` spec and unit/BDD coverage

Update the main spec MODIFIED requirement and the `@phase-quality-gates` unit fixtures so the gate
accepts a tier-2 fresh read-only reviewer and still fails `MODEL_SWITCH_REQUIRED` when `REVIEW_MODEL`
drops below tier 2. `STRONGER` stays parseable in tests for legacy compatibility.

## Risks / Trade-offs

- Lowering the review class is a real reduction in review strength vs 2026-09-29. Mitigation: fail-closed
  mechanics and honest-identity rule unchanged; tier 2 is a floor, so tier 3 and (future) tier 4
  reviewers remain eligible; strength is bounded by what the host can honestly attest, which the operator
  accepted for all phases and CONTROL.
- Because `modelTier` is `>=`, a future genuinely stronger reviewer re-enables stronger review without a
  script edit; the operator decision records that requirement stays honored per honesty.

## Migration Plan

No schema migration. Delivery order: red unit/BDD tests (tier-2 acceptance, tier-1 rejection) → edit
`PHASE_POLICY` → green tests → main-spec MODIFIED sync → neighboring suite → parity boundary → full
`pnpm verify`. Rollback reverts `review` to `DEEPSEEK` in `PHASE_POLICY`; no runtime/graph impact.

## Open Questions

- None for this carrier; a future decision may raise the floor back to tier 3 or higher once a
  honestly self-attesting stronger reviewer is available.