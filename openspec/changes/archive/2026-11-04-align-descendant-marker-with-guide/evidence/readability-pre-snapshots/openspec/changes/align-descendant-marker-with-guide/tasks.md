## 1. Planning
- [x] 1.1 Validate with `pnpm exec openspec validate align-descendant-marker-with-guide --strict`, obtain fresh PRE review and actual `pnpm phase:pre` PASS.
## 2. Alignment
- [x] 2.1 Add BDD and smallest real-browser axis regression; record RED using `pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts --grep 'descendant triangle center' --retries=0` before production.
- [x] 2.2 Change only footer left padding, replace superseded8px inset assertion with measured guide alignment, and pass the same focused browser command; inspect screenshots.
## 3. Integration
- [x] 3.1 Pass `pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts tests/e2e/journal-height-modes.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/browser-worker.spec.ts --retries=0`, `pnpm test:bdd --tags @descendant-marker-alignment`, `pnpm verify`, `pnpm test:parity`, `pnpm exec openspec validate --all --strict`, `pnpm build:desktop`; write OpenSpec Verify and obtain fresh POST plus actual `pnpm phase:post` PASS.

## 4. Operator follow-up: footer color and type
- [x] 4.1 Update coherent planning, preserve prior review evidence, validate strict OpenSpec and obtain fresh PRE and actual phase:pre PASS before test/source edits.
- [x] 4.2 Extend BDD and real footer regression; record RED for8px/shared rule color before CSS.
- [x] 4.3 Apply only descendant/metadata CSS appearance; pass focused footer/alignment contracts and inspect screenshots.
- [x] 4.4 Pass49 browser regressions, tagged BDD, pnpm verify, parity, strict OpenSpec and desktop build; obtain fresh POST and phase:post PASS, refresh desktop.

## 5. Operator correction: readable footer color
- [ ] 5.1 Update planning with explicit breadcrumb-color override, preserve pale-color evidence, validate and obtain fresh PRE plus actual phase:pre PASS before test/source edits.
- [ ] 5.2 Update BDD and real footer regression, record genuine RED, change only two CSS color properties and pass focused footer/alignment checks.
- [ ] 5.3 Pass49 browser regressions, taggedBDD, pnpm verify, parity, strict OpenSpec/build; inspect screenshots, obtain fresh POST plus phase:post PASS and refresh desktop.
