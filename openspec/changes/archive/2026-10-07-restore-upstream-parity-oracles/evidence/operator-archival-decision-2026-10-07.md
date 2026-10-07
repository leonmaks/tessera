# Operator archival decision — restore-upstream-parity-oracles — 2026-10-07

## Decision

The repository operator approved closing the `restore-upstream-parity-oracles` change as a historical
carrier via an operator archival decision, because it is not bound to the current phase (Phase 14 is the
final, archived phase; no Phase 15 is authorized and `ACTIVE_PHASE` stays `14`). This is an **operator
exception with an explicit, honest caveat**: the change is archived as a carrier even though its parser
half is not implementable in this environment. Archiving does **not** claim the parser oracle was
realized.

## What was established (executable, `compatible: true` / `upstream-execution`)

- **DB half is done and runs end-to-end on this host** (`compatible: true` via the pinned-upstream
  runner). `tessera_phase04_oracle.cljs` was authored clean-room, stored canonically under
  `tests/fixtures/parity/oracles/`, copied into `.reference/logseq/deps/db/script/`, and
  `tests/parity/properties-classes.test.ts`, `tests/parity/tasks-journals.test.ts` and
  `tests/parity/query-engine.test.ts` pass as pinned upstream differential evidence.
- Operator-approved mitigations (user-scoped PKCS12 truststore, `GIT_SSL_CAINFO`) resolved the
  DB-side pod/`git` download; no certificate/trust content is committed.
- `pnpm test:parity` state: only `tests/parity/parser-references.test.ts` fails with
  `UPSTREAM_PARSER_ORACLE_MISSING`.

## Unimplementable half (preserved as an open gate, not relabelled)

- **Parser half is not implementable here.** `deps/graph-parser` cannot be executed: native `bb`/Maven
  (aether) ignores `-Djavax.net.ssl.trustStore`, so every unresolved transitive Maven descriptor
  reaches `repo1.maven.org` and fails PKIX under the corporate MITM root. A manual `.m2` prefetch did
  not close the graph (e.g. `jaxb-api` &rarr; `jaxb-api-parent`). Because executing the oracle is
  prohibited without running it (would emit unvalidated reference output), `tessera_parser_oracle.cljs`
  was **not authored**; `UPSTREAM_PARSER_ORACLE_MISSING` stands.
- Consequently the open parser-half tasks (1.1/1.2 doc+provisioning, 2.2 authoring the parser oracle,
  3.2 full regression, 4.1/4.2 PRE/POST gate handoff) are **closed only as documented deferrals**, not
  as completed work. The `Pinned parser reference oracle` requirement in the change's delta is **not
  synced into the main `compatibility-oracle` spec** — the archive uses `--skip-specs` precisely so the
  main spec does not advertise a systematically-unfulfillable obligation. The requirement remains only
  in the archived delta as a historical record.
- The change is archived with `openspec archive --skip-specs`, so `specsUpdated: false` and no ADDED
  requirement reaches a main spec.

## Scope of this archive

- Applies to the `restore-upstream-parity-oracles` change only.
- This is an operator archival exception, not a machine phase gate (historical carrier outside current
  phase control; Phase 14 already passed its own `pnpm phase:pre`/`pnpm phase:post`). It does not bypass
  Phase 14's gate.
- No test was weakened or deleted; the DB-side evidence is real `compatible: true`, and the parser-side
  blocker is recorded (here, in `tasks.md`, in `evidence/detection-run-2026-09-29.md` and in
  `docs/source-map.md`) rather than hidden.

## Follow-through

- If a JDK/Maven path honoring a user truststore or a fully-closed local Maven repository becomes
  available, the parser half can be re-opened in a fresh change to author and execute
  `tessera_parser_oracle.cljs` and, only then, sync it into the main `compatibility-oracle` spec.
  `docs/phase-control/CURRENT_PHASE.md` remains `HANDOFF_REQUIRED` with Phase 14 as the final phase;
  Phase 15 is not authorized.