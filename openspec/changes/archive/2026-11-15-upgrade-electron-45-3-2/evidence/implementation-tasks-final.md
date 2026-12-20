# Tasks

## 1. Planning and reviewed handoff

- [x] 1.1 Capture inherited baseline/control and rollback files; validate planning with `pnpm exec openspec validate upgrade-electron-45-3-2 --strict`, obtain fresh read-only PRE for separate Phase11 scope and pass `pnpm phase:pre` before any test/production edit.

## 2. Regression and dependency upgrade

- [x] 2.1 Add @electron-upgrade BDD and minimal agreement regression; record expected44.7.0 RED with `node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/electron-version.test.ts` before changing dependencies.
- [x] 2.2 Upgrade only the manifest/lock/packager to45.3.2; verify `node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/electron-version.test.ts`, `node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags @electron-upgrade` and installed binary version. Inspect lock diff for unrelated changes.

## 3. Integration and closure

- [x] 3.0b Obtain PRE/hard PRE for RCA-scoped second callback, expand actual-callback regression with expected onePASS/one __name RED, apply the exact second arrow-to-method substitution and require twoPASS via `node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/desktop-content-gate.test.ts`; pass revised exact-diff integrity before another full acceptance.

- [x] 3.0 Pass fresh PRE and actual `pnpm phase:pre` for the exact inherited test dependency repair; record expected isolated-realm __name RED, change only restore arrow to object method, and pass `node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/desktop-content-gate.test.ts`; require exact-diff/inherited integrity proof before repeated full acceptance.

- [x] 3.1 Pass `pnpm build:desktop`, `pnpm test:desktop`, `pnpm package:desktop` and packaged binary version check; verify inherited hashes outside owned paths.
- [x] 3.2 Pass `pnpm test:parity`, `pnpm verify`, `pnpm exec openspec validate upgrade-electron-45-3-2 --strict` and `pnpm check:phase-gate`; record exit codes and unchanged oracle pin.
Required lifecycle closure (pending): 3.3 Obtain fresh read-only POST/OpenSpec Verify with evidence, pass `pnpm phase:post`, then archive only this change without spec sync; leave next phase disabled. No closure if any required command failed.

Resume checkpoint: official curl download and checksum-verified cache recovery succeeded; actual runtime45.3.2, focused unit and BDD PASS. Full acceptance is running. Earlier blockers and failed evidence remain preserved.

Implementation tracking excludes the final lifecycle action above to avoid a circular requirement that POST/archive be complete before implementation verification. Its original wording and all exit criteria remain mandatory, pending and unwaived. No future lifecycle work is checked complete; historical checkbox snapshots are retained.
