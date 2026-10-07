# Proposal

## Why

The pinned parser reference oracle — `deps/graph-parser/script/tessera_parser_oracle.cljs` — is the
only missing piece of the upstream differential surface for Phase 03. `tests/parity/parser-references.test.ts`
reports `UPSTREAM_PARSER_ORACLE_MISSING` and cannot reach `compatible: true` / `upstream-execution`.
The parser half was **deferred** when the `restore-upstream-parity-oracles` change was archived
(2026-10-07) under an explicit operator exception: `deps/graph-parser` cannot be executed on this host
because native `bb`/Maven ignores `-Djavax.net.ssl.trustStore`, so unresolved transitive Maven
descriptors reach `repo1.maven.org` and fail PKIX under the corporate MITM root. Authoring the oracle
unexecuted is prohibited by the harness contract (it would risk emitting unvalidated reference output).

This change opens the deferred parser-half work as its own handoff so that, when the environment allows
it, the work is well-scoped and can start without re-deriving the plan.

## What Changes (when the environment blocker is resolved)

- Author `tessera_parser_oracle.cljs` clean-room against the observable output contract already fixed by
  `tests/parity/parser-references.test.ts` (last stdout line = parser AST as JSON; page references read
  from `Link`/`Page_ref` nodes; code spans produce no page references).
- Store a canonical copy at `tests/fixtures/parity/oracles/tessera_parser_oracle.cljs` and copy it into
  `.reference/logseq/deps/graph-parser/script/` so provisioning can restore it mechanically.
- Execute and verify: `corepack pnpm exec vitest run tests/parity/parser-references.test.ts` must pass
  with `compatible: true` / `evidence: upstream-execution`.
- Only then sync the `Pinned parser reference oracle` requirement into the main `compatibility-oracle`
  spec (it was deliberately left out of main via `--skip-specs` at archive time).

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `compatibility-oracle`: add the pinned parser reference oracle as part of the executable
  upstream-evidence surface, with its observable output contract and fail-loud behavior when absent.

## Impact

Only parity reference-side artifacts: the author oracle fixture under `tests/fixtures/parity/oracles/`,
a checkout scratch file, and the `compatibility-oracle` spec delta. No product runtime, graph, worker or
UI code. Parity tests, normalizers and candidate providers stay untouched (the output contract is already
fixed by `tests/parity/parser-references.test.ts`). No persistence migration.

## Environment blocker (blocks start)

Not implementable until one of:
- a JDK/Maven path that honours a user truststore, or
- a fully closed local Maven repository.

Until then this change is a planning handoff only: no PRE review, no production edit, no archive. It is
not an active carrier and authorizes nothing.