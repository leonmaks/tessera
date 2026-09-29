# Tasks

## 1. Contract and documentation

- [ ] 1.1 Keep the `compatibility-oracle` delta for the two pinned oracle scripts; verify with `pnpm exec openspec validate restore-upstream-parity-oracles --strict`.
- [ ] 1.2 Document the checkout provisioning step (clone at the pinned SHA, install `deps/db` and `deps/graph-parser`, copy canonical oracles into `deps/*/script/`) in `docs/source-map.md`; verify by following the documented commands on a clean directory.

## 2. Reference-side implementation

- [x] 2.1 Author `tessera_phase04_oracle.cljs` (clean-room, output contract fixed by `tests/parity/properties-classes.test.ts`), store the canonical copy under `tests/fixtures/parity/oracles/` and copy it into `.reference/logseq/deps/db/script/`; verify with `corepack pnpm exec vitest run tests/parity/properties-classes.test.ts`.
- [ ] 2.2 Author `tessera_parser_oracle.cljs` the same way, store under `tests/fixtures/parity/oracles/` and copy into `.reference/logseq/deps/graph-parser/script/`; verify with `corepack pnpm exec vitest run tests/parity/parser-references.test.ts`.

## 3. Verification integration

- [x] 3.1 Confirm the affected differential tests pass end-to-end for the DB-side pair; verify with `corepack pnpm exec vitest run tests/parity/properties-classes.test.ts tests/parity/tasks-journals.test.ts`. The parser-side pair remains blocked by an environment limitation (see "Environment blocker" below).
- [ ] 3.2 Run strict OpenSpec validation, boundaries, typecheck and the complete regression suite; verify with `pnpm exec openspec validate --all --strict`, `pnpm check:boundaries`, `pnpm typecheck`, `pnpm test` and `pnpm test:bdd`.

## 4. Handoff checkpoint

- [ ] 4.1 Obtain an independent fresh-read-only PRE review at the level declared in `docs/phase-control/CURRENT_PHASE.md` before any production edit; verify with `pnpm phase:pre`.
- [ ] 4.2 Obtain an independent POST review at the declared level after OpenSpec Verify and machine PASS, then archive; verify with `pnpm phase:post` and `pnpm exec openspec validate --all --strict`.

## Environment blocker (parser-side) — 2026-09-29

`deps/db` is fully executable on this host: the phase04 oracle above is authored, installed
in the checkout and both DB-side parity tests pass. `deps/graph-parser` (parser oracle,
task 2.2) cannot be executed here:

- `nbb-logseq` builds its classpath through the pinned checkout's `bb.edn`, which declares
  `:pods {clj-kondo/clj-kondo}`. On this host outbound TLS fails revocation (`CRYPT_E_NO_REVOCATION_CHECK`
  / `PKIX path building failed`) because the corporate MITM root is not trusted by the
  default JVM/JSSE path. Operator approved user-scoped mitigations (see `evidence/`), which
  resolved pod download and git-clone, and the DB-side runtime.
- The remaining blocker is `native bb`'s Maven (aether) resolver: it does not honour
  `-Djavax.net.ssl.trustStore`, so every missing transitive Maven descriptor reaches
  `repo1.maven.org` and fails PKIX. A manual `.m2` prefetch (per operator direction) advanced
  through `cljs-bean`, `promesa`, `rewrite-edn`, `baldr`, `tools.reader`, `spec.alpha`,
  `core.specs.alpha`, `transit-clj`, `jackson-core`, `msgpack-core`, `ordered`,
  `datascript-transit`, `transit-cljs`, `persistent-sorted-set`, `extend-clj` plus parents,
  but the graph does not close (parent-pom chain such as `jaxb-api` &rarr; `jaxb-api-parent`)
  and the fetch loop hit its iteration limit without convergence. Authoring the parser oracle
  "by contract" without executing it would risk emitting unvalidated reference output, which
  is prohibited by the harness contract.

Consequence: task 2.2 and the parser-side half of task 3.1 are not completable by closure in
this environment. They require either a JDK/Maven path that honours a user truststore, a fully
closed local Maven repository, or an explicit operator/archival exception for the parser half.
This is recorded honestly; the environment blocker is not relabelled as an implementation
result, and the change is not archived while it stands.
