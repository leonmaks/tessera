# Tasks

## 1. Contract and documentation

- [x] 1.1 Extend the `phase-quality-gates` spec delta with the non-empty-fingerprint-map and fail-closed-Git-probe requirements; verify with `pnpm exec openspec validate harden-phase-gates --strict`.
- [x] 1.2 Align `docs/PHASE-QUALITY-GATES.md`: add `ARCHIVE_ALLOWED` to the required control-record field list, pin phases 06/11 test/fix worker to `Qwen3.8-Flash-Next-262k`, and document the evidence-before-transition fingerprint ordering rule; verify by reviewing the doc against `scripts/phase-quality-gate.mjs`.
- [x] 1.3 Extend the spec delta and process documents with the single-model (self-review) policy: `PHASE_POLICY[*].review` = DeepSeek tier 3 for all phases and CONTROL, remove the distinct-reviewer and tier-4 requirements, and document the operator decision file; verify with `pnpm exec openspec validate harden-phase-gates --strict`.

## 2. Executable gate

- [x] 2.1 Require a non-empty `reviewedArtifacts` map in `validateReview` and add unit fixtures for empty-map rejection; verify with `pnpm test tests/unit/phase-quality-gate.test.ts`.
- [x] 2.2 Add the Git repository/base-commit probe before scope checks and make probe failure produce FAIL findings; add unit fixtures covering probe failure; verify with `pnpm test tests/unit/phase-quality-gate.test.ts`.
- [x] 2.3 Remove the dead `evidenceFiles()` helper from `scripts/phase-quality-gate.mjs`; verify with `pnpm typecheck`.
- [x] 2.4 Change the review policy in `scripts/phase-quality-gate.mjs`: set `PHASE_POLICY[*].review` to `DEEPSEEK` for all phases and CONTROL, remove the `reviewerModel === implementationModel` rejection, and drop the tier-4 `STRONGER` review requirement; keep `STRONGER` in the `MODELS` registry for legacy parse compatibility; update unit fixtures so same-model fresh read-only review is accepted and `MODEL_SWITCH_REQUIRED` no longer fires for tier-3 review; verify with `pnpm test tests/unit/phase-quality-gate.test.ts`.

## 3. Verification integration

- [x] 3.1 Close the scenario coverage gaps named in the deferred POST-review findings (scope drift, `MODEL_SWITCH_REQUIRED`, POST-field failure branches, premature advancement) in unit and BDD contracts; add a BDD/unit scenario for the same-model fresh read-only review acceptance; verify with `pnpm test:bdd --tags @phase-quality-gates` and `pnpm test tests/unit/phase-quality-gate.test.ts`.
- [x] 3.2 Run strict OpenSpec validation, boundaries, typecheck and the complete regression suite; verify with `pnpm exec openspec validate --all --strict`, `pnpm check:boundaries`, `pnpm typecheck` and `pnpm test`.

## 4. Handoff checkpoint

- [x] 4.1 Obtain a fresh read-only PRE review at the revised review level (DeepSeek tier 3) before any production edit; verify with `pnpm phase:pre`.
- [x] 4.2 Obtain a fresh read-only POST review at the revised review level after OpenSpec Verify and machine PASS, then archive; verify with `pnpm phase:post` and `pnpm exec openspec validate --all --strict`.
