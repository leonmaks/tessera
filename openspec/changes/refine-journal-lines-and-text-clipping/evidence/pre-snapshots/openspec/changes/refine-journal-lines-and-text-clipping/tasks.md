## 1. Journal refinements
- [ ] 1.1 Obtain PRE PASS and actual pnpm phase:pre; write BDD and failing pure/browser regressions before code (pnpm test tests/unit/basic-block-geometry.test.ts; pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts --grep midpoint --retries=0).
- [ ] 1.2 Implement scoped line/hover/descendant refinements and pass focused checks (pnpm test tests/unit/basic-block-geometry.test.ts; pnpm test:bdd --tags @journal-line-clipping).
- [ ] 1.3 Run regressions and full checks (pnpm verify; pnpm test:parity; pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/day-page-layout.spec.ts tests/e2e/browser-worker.spec.ts --retries=0; pnpm exec openspec validate --all --strict; pnpm build:desktop).
- [ ] 1.4 Complete preservation/OpenSpec verification and independent POST plus actual pnpm phase:post.
