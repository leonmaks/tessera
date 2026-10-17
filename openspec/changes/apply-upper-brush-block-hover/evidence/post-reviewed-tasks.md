## 1. Upper brush
- [x] 1.1 Obtain independent PRE and actual pnpm phase:pre; update existing browser expectations and capture RED (pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts --grep 'chosen height' --retries=0).
- [x] 1.2 Apply scoped CSS and inspect1/5/30line surfaces; pass existing behavior checks (pnpm test:bdd --tags @journal-line-clipping).
- [x] 1.3 Complete regressions/full checks (pnpm verify; pnpm test:parity; pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/day-page-layout.spec.ts tests/e2e/browser-worker.spec.ts --retries=0; pnpm exec openspec validate --all --strict; pnpm build:desktop).
- [ ] 1.4 Complete preservation, OpenSpec Verify, independent POST and actual pnpm phase:post; refresh existing journal.
