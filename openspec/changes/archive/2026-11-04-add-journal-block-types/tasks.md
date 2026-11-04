## 1. Planning
- [x] 1.1 Freeze exact scope and inherited diff, validate `pnpm exec openspec validate add-journal-block-types --strict`, obtain fresh PRE and `pnpm phase:pre` PASS.
## 2. Domain and worker
- [x] 2.1 Add BDD/runtime/property contracts and record RED using `pnpm test tests/unit/journal-block-metadata.test.ts`; implement typed schemas/planner, additive protocol and worker atomic metadata/projection/empty-retention; pass same focused test and `pnpm test tests/property/journal-block-metadata.test.ts`.
## 3. Footer UI
- [x] 3.1 Record browser RED using `pnpm test:e2e tests/e2e/journal-block-types.spec.ts --retries=0`; implement aligned selector, summaries, optional inputs/popover, retained drafts/retry and semantic queue; pass same command plus `pnpm test tests/unit/basic-block-view.test.tsx` and inspect screenshots.
## 4. Integration
- [x] 4.1 Pass `pnpm test:e2e tests/e2e/journal-block-types.spec.ts tests/e2e/basic-journal-blocks.spec.ts tests/e2e/journal-height-modes.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/browser-worker.spec.ts tests/e2e/project-journal-worker.spec.ts --retries=0`, `pnpm test:bdd --tags @journal-block-types`, `pnpm verify`, `pnpm test:parity`, `pnpm exec openspec validate --all --strict`, `pnpm build:desktop`; write OpenSpec Verify, obtain fresh POST/`pnpm phase:post` PASS, refresh desktop. No commit/archive/sync.

## 5. POST repair
- [x] 5.1 Preserve failed POST, obtain fresh bounded PRE and actual phase:pre; verify `pnpm test:e2e tests/e2e/journal-block-types.spec.ts --grep 'popover keeps invalid' --retries=0` RED then add popover size observation and pass the same regression.
- [x] 5.2 Repeat integration commands from4.1 with fresh evidence and obtain a new independent POST/phase:post PASS; rebuild/refresh desktop before completing4.1.
