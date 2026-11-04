# Dependency maintenance verification, 2026-10-12

Implementation identity: GPT-6 (Codex, frontier family, as attested by developer context). No claim of an exact serving identifier or another model. Frozen Git base: `21392bc4afdf76e237a80559f5a8f0eca04334ec`. Pinned upstream baseline: `be800f171172c259d4dd942346e4d247a0783738`.

## Compatibility and implementation

The final root dependency changes are recorded in dependency-versions.json. Zod consumers are aligned at 4.6.6; graph-db uses @sqlite.org/sqlite-wasm 3.53.4-build2. Tiptap 3.31.4, esbuild 0.28.2 and @electron/packager 20.3.0 were already current. Internal workspace links and the Node >=22.20.0 floor are preserved. @types/node is the latest 22.x release, 22.20.5.

The final recursive npm inventory lists only four intentionally retained compatible releases: TypeScript 6.0.3, OpenSpec 1.13.2, Playwright 1.63.0 and Node 22 typings. TypeScript 7.0.2 lacks the Compiler API required by existing boundary analysis; OpenSpec 1.14.1 rejects seven existing specifications for long requirements; Playwright 1.64.0 fails to observe the packaged Electron first window. These failures were reproduced before selecting the highest compatible preceding stable releases. No assertions, baselines, tolerances or product sources were weakened.

Compiler configuration removes obsolete baseUrl, uses explicit relative path aliases and includes Vite's standard CSS ambient declarations. Strictness remains enabled. Packaging's existing Electron version constant matches 44.7.0. pnpm build permission for esbuild is explicitly true; release-age exceptions are limited to three exact Vitest 5.0.4 package versions requested by this update.

## Successful final checks

| Check | Actual result | Local log |
| --- | --- | --- |
| pnpm install --frozen-lockfile | PASS, 26 workspace projects | frozen-install-final.log |
| pnpm verify | PASS: boundaries, specs, phase audit, typecheck, 108 files / 421 tests | verify-compatible-final.log |
| pnpm test --maxWorkers=2 | PASS, 108 files / 421 tests | test-final-bounded-workers.log |
| pnpm test:property | PASS, 16 files / 33 tests | property.log |
| pnpm test:parity | PASS, 17 files / 36 tests | parity-final.log |
| pnpm test:bdd | PASS, 149 scenarios / 635 steps | bdd-compatible-final.log |
| pnpm test:desktop | PASS, 25 tests, final Playwright 1.63.0 | desktop-compatible-final.log |
| pnpm test:e2e | PASS, 138 tests / 1 existing skip, final Playwright 1.63.0 | e2e-compatible-final.log |
| pnpm exec openspec validate --all --strict | PASS, 25 items / 0 failures | openspec-compatible-final.log |
| pnpm build:web | PASS | build outputs also rebuilt by final BDD |
| pnpm build:desktop | PASS | build outputs also rebuilt by final BDD |
| pnpm package:desktop | PASS | package-desktop-sequential.log; final BDD repackaged successfully |

Final full web UI under Playwright 1.63.0 passed 138 tests with the unchanged existing fixme at tests/e2e/editor.spec.ts:121 (backlink UI rendering follow-up). An earlier full run under 1.64.0 also passed 138 tests with that skip; it is separate from the genuine final 1.63.0 result. POST evidence follows the independent review and final machine transition.

## Environment repairs and preserved failures

Initial parity failed because pinned parser/DB dependency environments could not resolve import-meta-resolve. The PRE planning's missing-parser-oracle interpretation was inaccurate; the actual executable baseline already reached the existing adapter. Only ignored pinned dependency installations were restored with frozen lockfiles and disabled lifecycle scripts; the pinned better-sqlite3 published native prebuild was installed explicitly. Pinned upstream source and tracked fixtures were not edited. Final parity and full verification execute the existing unchanged contracts and pass. See parity-environment-provenance.md for commands, actual intermediate failures and the explicit correction; historical broader parser qualification is not claimed complete.

Earlier logs preserve all actual failures: TypeScript 7 diagnostics and missing Compiler API, OpenSpec 1.14.1 validation, Playwright 1.64.0 packaged launch, missing pinned upstream dependencies, a packaging race with BDD, high-contention unit bootstrap timeout, and a Git GNU tar collision with Windows absolute paths. No failed result is relabeled PASS. Final verification uses isolated task TMP/TEMP directories and appends Git's POSIX utilities to PATH, preserving Windows tar.exe priority. The full final pnpm verify passed with its normal default test workers.

The archive and bundle sizes/hashes are in build-artifacts.json. The original 24 operator skill files and eight concurrent add-individual-block-folding planning/prototype files remain byte-identical, checked against their immutable manifests. They are preserved inputs, not maintenance implementation. Baseline, product tests and product sources remain unchanged. No next roadmap phase is enabled.

## Audit limitation

Final pnpm audit reports one HIGH advisory, GHSA-vfj7-8cjw-p6xm, in dev-only `@fission-ai/openspec -> fast-glob -> micromatch -> braces@3.0.3`. The registry reports no published patched version. Earlier four findings were reduced to this one; zero-vulnerability status is not claimed. Inventory and audit JSON preserve the actual remaining result.

Raw .log files are local ignored evidence. This summary and the final structured result/hashes preserve the outcomes without changing repository ignore rules.
