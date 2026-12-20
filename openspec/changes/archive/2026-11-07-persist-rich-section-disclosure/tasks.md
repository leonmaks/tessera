## 1. Specification and implementation

- [x] 1.1 Run strict OpenSpec, RED Vitest/Chromium and BDD binding checks, then fresh PRE and `pnpm phase:pre`.
- [x] 1.2 Implement local disclosure persistence and reader hit targets. Run focused Vitest and Chromium.

## 2. Acceptance and closure

- [x] 2.1 Run focused and adjacent Chromium, Cucumber, `pnpm verify` and `pnpm test:parity --maxWorkers=1`. Build Tessera and repeat the normal-profile restart and hit-target checks.
- [x] 2.2 Obtain fresh POST, run `pnpm phase:post`, synchronize and validate the spec, archive and lock the handoff.
