# Tasks

## 1. Contract and documentation

- [ ] 1.1 Document the `deps/graph-parser` provisioning step (clone at the pinned SHA, install
      `deps/graph-parser`, copy the canonical oracle into `deps/graph-parser/script/`) in
      `docs/source-map.md`; verify by following the documented commands on a clean directory.
      Verify: `pnpm exec openspec validate restore-parser-oracle --strict`.
- [ ] 1.2 Keep the `compatibility-oracle` delta scoped to the single parser oracle until its output
      contract is verified; do not sync it into the main spec before execution. Verify:
      `pnpm exec openspec validate --all --strict`.

## 2. Reference-side implementation (environment-gated)

- [ ] 2.1 **Blocked.** Author `tessera_parser_oracle.cljs` clean-room (output contract fixed by
      `tests/parity/parser-references.test.ts`), store the canonical copy under
      `tests/fixtures/parity/oracles/` and copy it into `.reference/logseq/deps/graph-parser/script/`;
      executed, not authored unexecuted. Requires the Maven/PKIX environment blocker to be resolved
      (JDK/Maven truststore honouring or a fully closed local Maven repository). Verify:
      `corepack pnpm exec vitest run tests/parity/parser-references.test.ts`.
- [ ] 2.2 **Blocked.** Run the full verifier chain once the oracle executes and reports
      `compatible: true` / `upstream-execution`; record results. Verify: `pnpm check:boundaries`,
      `pnpm typecheck`, `pnpm test`, `pnpm test:bdd`.
- [ ] 2.3 **Blocked.** Sync the `Pinned parser reference oracle` requirement into the main
      `compatibility-oracle` spec only after 2.1 executes and verifies. Verify:
      `pnpm exec openspec validate compatibility-oracle --type spec --strict`.

## 3. Handoff checkpoint (environment-gated)

- [ ] 3.1 **Blocked.** Obtain an independent fresh-read-only PRE review at the level declared in the
      active `docs/phase-control/CURRENT_PHASE.md` before any production edit. Verify: `pnpm phase:pre`.
- [ ] 3.2 **Blocked.** Obtain an independent POST review after OpenSpec Verify and machine PASS, then
      archive. Verify: `pnpm phase:post` and `pnpm exec openspec validate --all --strict`.

## Environment blocker — 2026-10-07

All tasks from 2.1 onward are blocked on the environment: `deps/graph-parser` cannot be executed on this
host because native `bb`'s Maven (aether) resolver ignores `-Djavax.net.ssl.trustStore`, so unresolved
transitive Maven descriptors reach `repo1.maven.org` and fail PKIX under the corporate MITM root (recorded
in the archived `restore-upstream-parity-oracles` evidence and `docs/source-map.md`). Authoring the oracle
without executing it is prohibited by the harness contract. This change remains a planning handoff:
no PRE review, no production edit, no archive while it stands. It is not an active carrier and authorizes
nothing; opening it does not start a phase automatically.