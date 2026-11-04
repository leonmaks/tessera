## 1. Input growth
- [ ] 1.1 Obtain fresh PRE/actual pnpm phase:pre; add BDD and capture genuine RED (pnpm test tests/unit/basic-block-presentation.test.ts; pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts --grep 'input growth' --retries=0).
- [ ] 1.2 Implement scoped input revision and measured growth; pass focused units and BDD (pnpm test tests/unit/basic-block-presentation.test.ts; pnpm test:bdd --tags @journal-input-growth).
- [ ] 1.3 Pass full verification, parity, regression and build (pnpm verify; pnpm test:parity; pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/day-page-layout.spec.ts tests/e2e/browser-worker.spec.ts --retries=0; pnpm exec openspec validate --all --strict; pnpm build:desktop).
- [ ] 1.4 Complete preservation/OpenSpec Verify, fresh POST/actual pnpm phase:post and refresh existing journal.
