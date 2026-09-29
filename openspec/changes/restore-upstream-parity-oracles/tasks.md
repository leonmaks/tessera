# Tasks

## 1. Contract and documentation

- [ ] 1.1 Keep the `compatibility-oracle` delta for the two pinned oracle scripts; verify with `pnpm exec openspec validate restore-upstream-parity-oracles --strict`.
- [ ] 1.2 Document the checkout provisioning step (clone at the pinned SHA, install `deps/db` and `deps/graph-parser`, copy canonical oracles into `deps/*/script/`) in `docs/source-map.md`; verify by following the documented commands on a clean directory.

## 2. Reference-side implementation

- [ ] 2.1 Author `tessera_phase04_oracle.cljs` (clean-room, output contract fixed by `tests/parity/properties-classes.test.ts`), store the canonical copy under `tests/fixtures/parity/oracles/` and copy it into `.reference/logseq/deps/db/script/`; verify with `corepack pnpm exec vitest run tests/parity/properties-classes.test.ts`.
- [ ] 2.2 Author `tessera_parser_oracle.cljs` the same way, store under `tests/fixtures/parity/oracles/` and copy into `.reference/logseq/deps/graph-parser/script/`; verify with `corepack pnpm exec vitest run tests/parity/parser-references.test.ts`.

## 3. Verification integration

- [ ] 3.1 Confirm the affected differential tests pass end-to-end; verify with `corepack pnpm exec vitest run tests/parity/properties-classes.test.ts tests/parity/tasks-journals.test.ts tests/parity/parser-references.test.ts`.
- [ ] 3.2 Run strict OpenSpec validation, boundaries, typecheck and the complete regression suite; verify with `pnpm exec openspec validate --all --strict`, `pnpm check:boundaries`, `pnpm typecheck`, `pnpm test` and `pnpm test:bdd`.

## 4. Handoff checkpoint

- [ ] 4.1 Obtain an independent fresh-read-only PRE review at the level declared in `docs/phase-control/CURRENT_PHASE.md` before any production edit; verify with `pnpm phase:pre`.
- [ ] 4.2 Obtain an independent POST review at the declared level after OpenSpec Verify and machine PASS, then archive; verify with `pnpm phase:post` and `pnpm exec openspec validate --all --strict`.
