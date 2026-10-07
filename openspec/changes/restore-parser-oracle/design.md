# Design

## Context

The differential test for Phase 03 (`tests/parity/parser-references.test.ts`) invokes one reference
provider in the pinned checkout: `deps/graph-parser/script/tessera_parser_oracle.cljs`. The oracle was
never authored because executing it on this host is blocked by a Maven/PKIX environment failure (the
`tessera_parser_oracle.cljs` output contract was instead left unvalidated and its authoring deferred).
The candidate side, normalizers, fixtures and invocation command are already fixed in the repository, so
the reference-side output contract is fully determined by reading `tests/parity/parser-references.test.ts`.

## Goals / Non-Goals

**Goals (when the environment blocker is resolved):**

- Author `tessera_parser_oracle.cljs` clean-room so `tests/parity/parser-references.test.ts` reports
  `compatible: true` / `upstream-execution`.
- Keep a canonical copy in the repository (`tests/fixtures/parity/oracles/`) so a fresh `.reference/logseq`
  provisioning can restore the scratch file mechanically.
- Keep clean-room discipline: study the pinned upstream mldoc parser API used by `deps/graph-parser` and
  write independent ClojureScript; no transliteration of candidate TypeScript logic.

**Non-Goals (until the environment blocker is resolved):**

- No PRE review, production edit, or archive of this change while the Maven/PKIX blocker stands.
- No rework of the already-restored DB-side oracles (`tessera_phase04_oracle.cljs` is done and
  `compatible: true`).
- No product graph, worker, or UI code.

## Decisions

### Output contract comes from the test

`tests/parity/parser-references.test.ts` defines the parser AST extraction: the oracle accepts one
base64-encoded `{content, format}` argument and prints a JSON AST as the last stdout line; page
references come from `Link`/`Page_ref` nodes and code spans produce no page references. The oracle
implements exactly this shape; no new fields, no new comparison semantics.

### Clean-room implementation path

The oracle calls the pinned mldoc parsing entry point used by `deps/graph-parser` and serializes the
AST. It is invoked via the existing pinned-upstream runner so pin verification stays mandatory.

### Canonical copy lives in the repo

`tests/fixtures/parity/oracles/tessera_parser_oracle.cljs` becomes a tracked fixture; provisioning
(document in tasks) copies it into the checkout path the test expects. The pinned checkout remains a
scratch environment.

## Risks / Trade-offs

- [Risk] A re-authored oracle could drift from any historical internal choices. → Comparability is
  defined by printed observables and the normalizer, not by internal implementation; the test pins the
  exact observable contract.
- [Risk] Babashka/Maven resolution could keep failing through the corporate proxy even after a partial
  mitigation. → Failures surface as explicit command errors, never as a false parity PASS; if the
  environment blocker cannot be resolved, this change stays a planning handoff and is not archived.
- [Risk] `openspec validate` could treat an open-tasks planning change as "incomplete". → It validates
  artifact shape, not task execution; the open parser-half tasks are the point of this change.

## Migration Plan

1. Resolve the environment blocker (JDK/Maven truststore or closed local Maven repository).
2. Author the parser oracle; store the canonical copy; copy into the provisioned checkout.
3. Run `tests/parity/parser-references.test.ts` (must be `compatible: true` / `upstream-execution`),
   then the parity + verify chain.
4. Sync the `Pinned parser reference oracle` requirement into the main `compatibility-oracle` spec.
5. Obtain an independent PRE review before the production edit, and an independent POST review before
   archive, per the standing control record.

Rollback removes the fixture copy and checkout scratch file; no other artifact is affected.