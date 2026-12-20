# Tasks

## 1. Diagnose before repair

- [x] 1.1 Freeze inherited dirty files, original CEM07/helper bytes, archived evidence and HEAD using `node openspec/changes/fix-cem07-coordinate-timeout/evidence/capture-baseline.mjs`; inspect the original timeout and current contracts.
- [x] 1.2 Execute the single original traced CEM07 diagnostic with `pnpm test tests/unit/table-view-coordinate-options.test.ts --config openspec/changes/fix-cem07-coordinate-timeout/evidence/diagnostic.config.mjs --maxWorkers=1`; analyze exact pending actions and record bounded causal experiments before any further run. Preserved launch/storage boundary failures, unchanged diagnostic PASS, controlled original-file timeout trace and historical graph forensic evidence; fresh causal recovery review PASS for planning only.
- [x] 1.3 Establish and document the cause in evidence/root-cause.md; revise the precise repair scope, observable BDD, permanent regression path and command list, validate with `pnpm exec openspec validate fix-cem07-coordinate-timeout --strict`, obtain fresh independent PRE and run `pnpm phase:pre` before source edits.

## 2. Regression and minimal repair

- [x] 2.1 Add CEM10 BDD, strengthen wrapper to both named tests and install the exact proposed shared scenario/scheduler without readiness assertions; record expected hidden-Columns RED with `pnpm test tests/unit/table-view-coordinate-options.test.ts --config openspec/changes/fix-cem07-coordinate-timeout/evidence/regression-red.config.mjs --maxWorkers=1 -t CEM10` and inspect trace/scheduler evidence before repair.
- [x] 2.2 Insert only the two reviewed readiness assertions after Alt+F10; pass `pnpm test tests/unit/table-view-coordinate-options.test.ts --maxWorkers=1` with both named tests, preserving original assertions, fixtures and30000ms limits; compare exact RED→GREEN insertion and freeze5 source files.

## 3. Independent acceptance

- [x] 3.1 Pass `pnpm test:bdd --tags @table-view-coordinate-options`, `pnpm test:e2e tests/e2e/compact-editor-menu.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/rich-block-table-views.spec.ts --workers=1 --retries=0 --max-failures=1`, `pnpm test:parity`, normal non-DEBUG `pnpm verify`, `pnpm exec openspec validate --all --strict` and `pnpm check:phase-gate`; run `node openspec/changes/fix-cem07-coordinate-timeout/evidence/check-integrity.mjs --post` to verify inherited immutability, exact scoped freeze and unchanged production/benchmarks.
- [x] 3.2 Obtain fresh independent POST after OpenSpec verification, run actual `pnpm phase:post`, sync only if a reviewed delta exists, then archive this change and obtain fresh read-only closure review; verify `pnpm check:phase-gate` with next phase disabled.
