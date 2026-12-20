## 1. Contract and implementation

- [x] 1.1 Run strict OpenSpec, BDD binding checks and RED Vitest/Chromium, then obtain fresh PRE and `pnpm phase:pre`.
- [x] 1.2 Share the canonical disclosure key across renderer handoffs and persistence. Run focused Vitest and Chromium.

## 2. Acceptance and closure

- [x] 2.1 Run focused and adjacent Chromium, Cucumber, `pnpm verify` and `pnpm test:parity --maxWorkers=1`. Rebuild and verify the normal-profile nested edit/restart with exact restoration.
- [x] 2.2 Obtain fresh POST, run `pnpm phase:post`, synchronize and validate the spec, archive and lock the handoff.
