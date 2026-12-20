## 1. Freeze and test

- [x] 1.1 Review the separate renderer handoff, scenarios and scoped repairs, freeze inherited work and run `openspec validate add-journal-outline-tabs --strict` and `pnpm phase:pre`.
- [x] 1.2 Add executable behavior tests before production, capture RED with `pnpm test tests/unit/journal-outline.test.ts` and `pnpm test:e2e tests/e2e/journal-outline-tabs.spec.ts`.

## 2. Implement and verify

- [x] 2.1 Implement caret, disclosure, context menu, dates and guarded day/block tabs. Migrate superseded placement tests and run `pnpm typecheck` and `pnpm test:e2e tests/e2e/journal-outline-tabs.spec.ts`.
- [x] 2.2 Verify affected suites and snapshots with `pnpm test:parity`, `pnpm verify`, `node openspec/changes/add-journal-outline-tabs/scope.mjs`, and independent `pnpm phase:post` before any archive.

## 3. Restore the journal tabs after restart

- [x] 3.1 Review the persistence extension and record a fresh PRE PASS. Add executable restart behavior and a failing storage contract before production edits.
- [x] 3.2 Persist and restore graph-scoped tab identifiers. Test the active day and block, order, closed and missing tabs, and explicit navigation.
- [x] 3.3 Verify the desktop relaunch, scope, parity, `pnpm verify` and a fresh independent POST.

## 4. Match the journal block typography

- [x] 4.1 Review the scoped typography extension and record a fresh PRE PASS. Specify reading and editing and capture failing style and browser tests.
- [x] 4.2 Apply the shared typography, verify the journal controls and geometry, and build and restart the desktop app.
- [x] 4.3 Run BDD, parity, `pnpm verify`, scope and a fresh independent POST.

## 5. Compact one-line journal rows

- [x] 5.1 Review the spacing change and record a fresh PRE PASS. Specify the geometry and capture a failing render contract and browser regression.
- [x] 5.2 Apply the 31 px step and verify sizing, layout and hierarchy. Build and restart the desktop app.
- [x] 5.3 Run BDD, parity, `pnpm verify`, scope and a fresh independent POST.

## 6. Match measured bullet geometry

- [x] 6.1 Specify the dot, halo and retained guides. Capture a failing browser geometry contract and independent PRE.
- [x] 6.2 Match the dot and halo in the journal gutter and verify the desktop build and restart.
- [x] 6.3 Run BDD, parity, `pnpm verify`, scope and a fresh independent POST.
