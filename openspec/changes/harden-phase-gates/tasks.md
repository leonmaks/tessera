# Tasks

## 1. Contract and documentation

- [ ] 1.1 Extend the `phase-quality-gates` spec delta with the non-empty-fingerprint-map and fail-closed-Git-probe requirements; verify with `pnpm exec openspec validate harden-phase-gates --strict`.
- [ ] 1.2 Align `docs/PHASE-QUALITY-GATES.md`: add `ARCHIVE_ALLOWED` to the required control-record field list, pin phases 06/11 test/fix worker to `Qwen3.8-Flash-Next-262k`, and document the evidence-before-transition fingerprint ordering rule; verify by reviewing the doc against `scripts/phase-quality-gate.mjs`.

## 2. Executable gate

- [ ] 2.1 Require a non-empty `reviewedArtifacts` map in `validateReview` and add unit fixtures for empty-map rejection; verify with `pnpm test -- tests/unit/phase-quality-gate.test.ts`.
- [ ] 2.2 Add the Git repository/base-commit probe before scope checks and make probe failure produce FAIL findings; add unit fixtures covering probe failure; verify with `pnpm test -- tests/unit/phase-quality-gate.test.ts`.
- [ ] 2.3 Remove the dead `evidenceFiles()` helper from `scripts/phase-quality-gate.mjs`; verify with `pnpm typecheck`.

## 3. Verification integration

- [ ] 3.1 Close the scenario coverage gaps named in the deferred POST-review findings (scope drift, `MODEL_SWITCH_REQUIRED`, POST-field failure branches, premature advancement) in unit and BDD contracts; verify with `pnpm test:bdd --tags @phase-quality-gates` and `pnpm test -- tests/unit/phase-quality-gate.test.ts`.
- [ ] 3.2 Run strict OpenSpec validation, boundaries, typecheck and the complete regression suite; verify with `pnpm exec openspec validate --all --strict`, `pnpm check:boundaries`, `pnpm typecheck` and `pnpm test`.

## 4. Handoff checkpoint

- [ ] 4.1 Obtain an independent fresh-read-only PRE review at the review level declared in `docs/phase-control/CURRENT_PHASE.md` before any production edit; verify with `pnpm phase:pre`.
- [ ] 4.2 Obtain an independent POST review at the declared review level after OpenSpec Verify and machine PASS, then archive; verify with `pnpm phase:post` and `pnpm exec openspec validate --all --strict`.
