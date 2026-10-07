# Design

## Context

The differential tests for Phase 03 (parser references) and Phase 04 (properties, tasks, classes, journals) invoke two oracle scripts inside the pinned checkout. The original scripts existed only on the authoring machine's checkout and were lost with it; this change re-creates them. The candidate side, normalizers, fixtures and invocation commands of the parity tests are already fixed in the repository, so the reference-side output contract is fully determined by reading those tests — this restores previously specified behavior rather than defining new semantics.

## Goals / Non-Goals

**Goals:**

- Restore executable upstream evidence for the three affected parity tests on any provisioned checkout.
- Keep canonical copies in the repository so a fresh `.reference/logseq` provisioning can restore the scratch files mechanically.
- Keep clean-room discipline: study upstream library APIs and existing test namespaces; write independent ClojureScript, no transliteration of candidate TypeScript logic.

**Non-Goals:**

- No changes to parity tests, providers, normalizers or fixture JSON.
- No product graph, worker or UI code.
- No modification of the pinned checkout's tracked content beyond the two untracked scratch scripts under `deps/*/script/`.

## Decisions

### Output contracts come from the tests

`tests/parity/properties-classes.test.ts` defines the phase04 snapshot exactly (`typedNumber`, `taskTag`, `taskStatus`, `journalCanonical`, `cycleRejected`, last stdout line JSON). `tests/parity/tasks-journals.test.ts` consumes a subset. `tests/parity/parser-references.test.ts` defines the parser AST extraction (last stdout line JSON array; page references read from `Link`/`Page_ref` nodes). The oracles implement exactly these shapes; no new fields, no new comparison semantics.

### Clean-room implementation path

The phase04 oracle composes pinned-library capabilities already exercised by upstream's own suites (`deps/db/test` namespaces cover class inheritance cycle rejection, property typing, task classes, journal identity); the oracle arranges the fixture operations and prints observations. The parser oracle calls the pinned mldoc parsing entry point used by `deps/graph-parser` and serializes the AST. Both are invoked via the existing pinned-upstream runner so pin verification stays mandatory.

### Canonical copies live in the repo

`tests/fixtures/parity/oracles/tessera_phase04_oracle.cljs` and `tessera_parser_oracle.cljs` become tracked fixtures. The pinned checkout remains a scratch environment: provisioning (documented in tasks) copies each canonical file into the checkout path the tests expect. This prevents a repeat of the silent loss while leaving test invocation untouched.

## Risks / Trade-offs

- [Risk] A re-authored oracle could drift from the original script's internal choices. → Comparability is defined by printed observables and the normalizer, not by internal implementation; the tests pin the exact observable contract.
- [Risk] Babashka/maven resolution of nbb dependency caches could fail through the corporate proxy. → This affects all pinned-route execution equally and is an environment concern; failures surface as explicit command errors, never as false parity PASS.

## Migration Plan

1. Author both oracles; store canonical copies; copy into the provisioned checkout.
2. Run the three targeted parity tests, then the full suite and BDD.
3. Independent PRE review precedes production edits per the standing control record; independent POST review precedes archive.

Rollback removes the fixture copies and checkout scratch files; no other artifact is affected.
