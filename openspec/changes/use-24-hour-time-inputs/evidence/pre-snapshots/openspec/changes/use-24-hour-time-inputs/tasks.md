## 1. Planning and PRE
- [ ] 1.1 Freeze scope/HH24 decision; run `pnpm exec openspec validate use-24-hour-time-inputs --strict`, fresh PRE PASS and `pnpm phase:pre`.
## 2. Regression-first implementation
- [ ] 2.1 Add BDD and failing unit/property/browser checks; record RED with `pnpm test tests/unit/time-input-24.test.tsx tests/property/time-input-24.test.ts`; implement shared input/two integrations and rerun focused tests GREEN.
## 3. Integration and verification
- [ ] 3.1 Run `pnpm test:bdd --tags @time-input-24`, `pnpm test:e2e tests/e2e/journal-block-types.spec.ts tests/e2e/event-card.spec.ts tests/e2e/project-journals.spec.ts --retries=0`, `pnpm verify`, `pnpm test:parity`, `pnpm exec openspec validate --all --strict`, `pnpm build:desktop`; record OpenSpec Verify.
- [ ] 3.2 Fresh POST PASS, `pnpm phase:post`, then `pnpm exec openspec instructions apply --change use-24-hour-time-inputs --json` all_done. No commit/archive/next phase.
