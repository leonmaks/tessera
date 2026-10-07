# Detection run evidence — 2026-09-29

Change: `restore-upstream-parity-oracles`. Pinned checkout `be800f171172c259d4dd942346e4d247a0783738`.

## What was established

The `deps/db` reference side is now executable on this host end-to-end. Two independently
authored concerns were opened as part of diagnosing why the three DB/parser parity suites
previously failed with `UPSTREAM_*_ORACLE_MISSING`:

1. TLS across the corporate MITM root for the native `bb` pod resolver and `git` clone.
   Operator-approved mitigations (see operator approvals in the change record):
   - user-scoped PKCS12 truststore + `-Dcom.sun.net.ssl.checkRevocation=false` resolved the
     pinned `:pods {clj-kondo/clj-kondo}` download once; pod cached under `~/.babashka/pods`;
   - `GIT_SSL_CAINFO` resolved cloning the pinned `logseq/datascript` and
     `lambdaisland/glogi` git deps into `~/.gitlibs`.
   The user-scoped trust artifacts were held under the repo root temporarily for the run and
   removed afterwards; no certificate/trust content is committed.
2. `tessera_phase04_oracle.cljs` was authored clean-room against the observable contract fixed
   by `tests/parity/properties-classes.test.ts` and `tests/parity/tasks-journals.test.ts`, placed
   canonically under `tests/fixtures/parity/oracles/` and copied into
   `.reference/logseq/deps/db/script/`. It reports the typed-number, task-tag/status,
   journal-canonical and class-cycle-rejection observables.

## Actual parity result (`pnpm test:parity`)

```text
Test Files  1 failed | 15 passed (16)
Tests       1 failed | 33 passed (34)
```

Passing (pinned-upstream differential, `compatible: true` / `upstream-execution`):
- `properties-classes.test.ts`
- `tasks-journals.test.ts`
- `query-engine.test.ts`
- plus the remaining 12 unchanged parity suites.

Failing only:
- `parser-references.test.ts` -> `UPSTREAM_PARSER_ORACLE_MISSING`.

## Remaining environment blocker (parser side)

`deps/graph-parser` cannot be executed on this host. Native `bb` Maven (aether) ignores
`-Djavax.net.ssl.trustStore`, so each unresolved transitive Maven descriptor reaches
`repo1.maven.org` and fails PKIX. A manual `.m2` prefetch advanced through `cljs-bean`,
`promesa`, `rewrite-edn`, `baldr`, `tools.reader`, `spec.alpha`, `core.specs.alpha`,
`transit-clj`, `jackson-core`, `msgpack-core`, `ordered`, `datascript-transit`,
`transit-cljs`, `persistent-sorted-set`, `extend-clj` plus parent poms, but the graph does not
close (e.g. `jaxb-api` &rarr; `jaxb-api-parent`) and the fetch loop hit its iteration limit.
Consequently `tessera_parser_oracle.cljs` was NOT authored unexecuted (prohibited by the
harness contract) and is recorded as an environment blocker, not changed evidence. Details in
`openspec/changes/restore-upstream-parity-oracles/tasks.md` and `docs/source-map.md`.

The change is NOT archived while this blocker stands.