## 1. Planning and baseline

- [x] 1.1 Record npm stable versions, engines/peers, baseline builds, original dirty paths and standing parity failure; verify with `pnpm outdated -r --format json`, `pnpm build:desktop` and `pnpm test:parity`.
- [x] 1.2 Validate planning and obtain fresh read-only PRE review before dependency/configuration edits; verify with `pnpm exec openspec validate update-compatible-dependencies --strict` and `pnpm phase:pre`.

## 2. Compatible updates

- [x] 2.1 Update external dependencies throughout the workspace, keep Node typings at latest 22.x, resolve explicit build permissions and refresh lockfile; verify with `pnpm update -r --latest`, `pnpm install --frozen-lockfile` and `pnpm outdated -r --format json`.
- [x] 2.2 Evaluate latest TypeScript and repair obsolete compiler configuration only after its diagnostic, or retain the highest executable-compatible compiler; verify with `pnpm typecheck`.
- [x] 2.3 Match packaging Electron version to the installed release and rebuild application outputs; verify with `pnpm build:web`, `pnpm build:desktop`, `pnpm package:desktop` and packaged runtime version inspection.

## 3. Regression and qualification

- [x] 3.1 Run unit/property/BDD/UI and parity regression checks without changing expectations; verify with `pnpm test`, `pnpm test:property`, `pnpm test:bdd`, `pnpm test:e2e`, `pnpm test:desktop` and `pnpm test:parity`; record every real result.
- [x] 3.2 Require full verification and strict OpenSpec validation; verify with `pnpm verify` and `pnpm exec openspec validate --all --strict`. Preserve any standing oracle failure as a blocker, never as PASS.
- [x] 3.3 Obtain fresh read-only POST review, pass the machine POST gate and archive only when all exits pass; verify with `pnpm phase:post`. If blocked, leave this task and failed acceptance tasks open with honest evidence.
