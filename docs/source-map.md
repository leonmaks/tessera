# Source map

Maintain this table while implementing parity.

## 2026-09-15 local editor and upstream setup update

The live React editor now executes semantic operations against a serialized Node worker and filesystem SQLite. `tests/e2e/working-editor.spec.ts` verifies durable edits, caret/keyboard behavior, actual tree controls, errors, two tabs, Markdown download and responsive sizing. `tests/unit/editor-worker.test.ts` terminates and restarts a real Node worker and checks acknowledged data. This supersedes the old Phase 07 smoke-screen evidence, but does not establish upstream editor parity.

The exact baseline `be800f171172c259d4dd942346e4d247a0783738` has now been fetched into ignored `.reference/logseq` (earlier entries saying no checkout describe the earlier state). Inspected the pinned `deps/outliner/README.md`, `deps/outliner/package.json`, `deps/outliner/nbb.edn`, `.github/workflows/deps-outliner.yml`, `docs/develop-logseq*.md` and outliner test entry points to identify the supported nbb test route. No implementation was copied or transliterated. Local setup includes locked outliner npm dependencies, built native SQLite binding, and portable Babashka/Clojure tools. Merely preparing or passing upstream's own tests must not be counted as candidate/reference differential evidence.

The pinned upstream outliner suite subsequently executed successfully: 105 tests / 380 assertions. A focused `logseq.outliner.op-test/collapse-expand-blocks-op` run also passed (1 test / 2 assertions), establishing that upstream persists `:block/collapsed?` through graph transactions. This conflicts with Tessera's current local-only collapse specification. The product decision is open; no candidate behavior or compatibility normalizer was silently changed.

Full phase gates remain open. See `openspec/changes/working-editor/verification.md` for actual test results and limits.

| Capability | Upstream path / evidence | Pinned SHA | Candidate tests | Notes |
|---|---|---:|---|---|
| Worker authority | `docs/agent-guide/implemented/architecture/2026-08-24-logseq-runtime-and-engineering-guide.md` | TBD | render/worker contracts | Worker DB authoritative |
| Plugin types | `libs/src/LSPlugin.ts` | be800f171172c259d4dd942346e4d247a0783738 | plugin contract/parity tests | Preserve targeted `DB`, `Editor`, `Commands` shapes without raw DB writes |
| DB queries | `libs/guides/db_query_guide.md` | TBD | query parity | DSL + Datalog |
| DB properties | `libs/guides/db_properties_guide.md` | TBD | property parity | First-class property entities |
| Markdown mirror | `docs/logseq-markdown-syntax.md` | TBD | import/export golden tests | Semantic round trip |

## Phase 00 harness evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. No repinning was performed.

`tests/parity/harness.test.ts` exercises independently authored synthetic providers and `tests/fixtures/parity/harness/canonical.json`. These are harness contract checks, not upstream behavioral parity. There is no local upstream checkout. An attempt to inspect `libs/src/LSPlugin.ts` at the pinned SHA through the web reader failed to fetch; no upstream source behavior was inferred from that attempt. The earlier TBD rows remain unverified and must be resolved during their behavioral phases.

Repository integration evidence: the installed Cucumber 13.2.1 loader (`lib/configuration/from_file.js`) reads an ESM default export as the default profile. The bootstrap's nested default object discovered zero scenarios. `tests/unit/bdd-config.test.ts` permanently reproduces detection through the real configuration API; after correction seven Phase 00 scenarios execute.

The pinned checkout is now verified by `pnpm baseline:run` before any upstream command is accepted. `packages/compatibility-oracle/src/upstream-runner.ts` rejects missing or mismatched checkouts; `scripts/run-pinned-upstream.mjs -- pnpm --dir deps/outliner test` is the reproducible command route for executing the upstream outliner suite. This verifies provenance and command routing, not candidate/reference parity by itself. The verification ledger records this distinction and the explicit `TESSERA-LOCAL-COLLAPSE` deviation.

## Phase 01 transaction evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. GitHub's release listing identifies `be800f1` as a verified upstream commit; the upstream README documents the DB version as DB graphs. Phase 01 uses this bounded evidence, the DB-first authority contract in `docs/ARCHITECTURE.md`, and independently authored tests in `tests/unit/{transaction-engine,graph-pull,graph-db-migrations,graph-db-recovery,post-commit-listeners}.test.ts`.

The standard-library adapter is qualified against the project's Node floor: the [Node SQLite API](https://nodejs.org/api/sqlite.html) documents `DatabaseSync` as introduced in Node 22.5 and available without the experimental flag from Node 22.13. The local runtime test also opened, wrote and read an in-memory database through `node:sqlite`.

`tests/fixtures/parity/transaction-engine/create-entity.scenario.json` is executed against the TypeScript SQLite candidate. Its reference is explicitly `test-double`; it establishes normalizer and candidate fixture behavior only. Pinned executable upstream adapter: **UNAVAILABLE** — no local upstream checkout or runnable upstream graph harness is present. The report marks `compatible: false`; no L0 upstream parity is claimed.

## Phase 02 outliner evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. The pinned upstream file [`deps/outliner/src/logseq/outliner/core.cljs`](https://github.com/logseq/logseq/blob/be800f171172c259d4dd942346e4d247a0783738/deps/outliner/src/logseq/outliner/core.cljs) was inspected as behavioral evidence only. Its move operation accepts a collection of blocks, derives top-level roots before moving, and transacts the operation after deriving structural changes. The independent TypeScript design therefore preserves root selection, hierarchy and single-commit behavior, but does not copy the implementation or its data representation.

`tests/fixtures/parity/outliner/{insert-after,structural-commands}.scenario.json` are executed through a runtime-validated common scenario schema. They cover insertion, single/multi move, indent, outdent, split, merge and deletion against the SQLite candidate and a declared static test double. Pinned executable upstream adapter: **UNAVAILABLE** — the repository has no runnable upstream graph harness. Reports set `compatible: false`; L1 upstream parity is not claimed.

## Phase 03 parser evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. The pinned upstream syntax documentation is listed by the baseline as `docs/logseq-markdown-syntax.md`; it establishes the compatibility surface, while the implementation is independently scanner-based and does not copy upstream code. `tests/fixtures/parity/parser/page-and-code.scenario.json` checks a semantic page ref against an excluded code literal through the parser candidate and an explicit test double. Pinned executable upstream parser adapter: **UNAVAILABLE**; report `compatible: false`, so no L2 claim is made.

Committed derivation is now exercised by `tests/unit/editor-runtime.test.ts`: outliner mutations parse block content independently, persist one canonical `:references/semantic-json` fact in the same authoritative transaction, and the graph worker derives immutable exact backlinks from that committed fact. A code span replaces the fact and therefore removes the backlink without substring matching. This is candidate evidence only; it does not change the unavailable upstream-adapter status.

`tests/parity/parser-references.test.ts` is designed to execute `page-and-code.scenario.json` through the independently authored upstream adapter script at the pinned graph-parser checkout, invoking upstream `logseq.graph-parser.mldoc/get-references`, normalizing only its returned page-reference AST nodes, and comparing the same fixture with Tessera (code spans excluded on both sides). This parser-oracle route is NOT reproducible on this host, however: native `bb`'s Maven resolver fails PKIX on unreachable `repo1.maven.org` descriptors and the manual `.m2` prefetch does not close the graph (see the 2026-09-29 `UPSTREAM_PARSER_ORACLE_MISSING` record below). The parity test therefore currently reports `UPSTREAM_PARSER_ORACLE_MISSING` as an environment blocker and does not emit upstream-execution evidence; it is retained without being relabelled as compatibility. The page-reference/AST comparison is candidate coverage via `tests/unit/parser.test.ts`, `tests/unit/references.test.ts`, `tests/unit/editor-runtime.test.ts` and the `page-and-code.scenario.json` test-double parity report.

## Phase 04 property/task evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. The independently installed pinned `deps/db` test route was executed with `pnpm --dir .reference/logseq/deps/db test` and portable Babashka on PATH. It loads `logseq.db.frontend.class-test`, `property-test`, `property.type-test` and `logseq.db.sqlite.build-test`; the latter explicitly tests `:build/class-extends` cycle rejection and diamond inheritance. `sqlite/export_test.cljs` additionally has fixtures stating that identical journal pages are merged, and `sqlite/create_graph_test.cljs` checks the built-in Task class properties.

`tests/parity/properties-classes.test.ts` and `tests/parity/tasks-journals.test.ts` now run the independently-authored oracle at `deps/db/script/tessera_phase04_oracle.cljs` through `scripts/run-pinned-upstream.mjs`. The common fixture is `tests/fixtures/parity/phase04/db-observables.json`; candidate and oracle compare typed number preservation, class-cycle rejection, a task's observable classification/status, and date-canonical journal identity. The normalizer intentionally compares only public semantic observations: upstream represents task classification with `:logseq.class/Task` while Tessera represents it with committed `:task/status`; SQLite ids, idents, page formatting and transaction internals are excluded. This is executable pinned-upstream differential evidence for that bounded Phase 04 corpus.

`tests/fixtures/parity/properties/typed-number.scenario.json` remains an older explicit `test-double` harness fixture with `compatible: false`; it does not contribute to this parity claim. Tessera's durable semantic regression coverage is `tests/unit/semantic-services.test.ts`, including typed validation, canonical journal date identity across different requested UUIDs, serialized concurrent lookup, class-cycle rejection and property-name ordering.

## Phase 05 query evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. `tests/parity/query-engine.test.ts` creates the independently-authored `tests/fixtures/parity/query/basic.edn` through the pinned `deps/db/script/create_graph.cljs` CLI and runs the same Datalog predicate through pinned `deps/db/script/query.cljs`. It compares only the public result `alpha task`; generated ontology entities, SQLite ids and storage layout are intentionally excluded. The runner uses `scripts/run-pinned-upstream.mjs`, verifies the pinned SHA first, and reports `upstream-execution` evidence.

Browser/Node command evidence: `tests/e2e/browser-worker.spec.ts` runs the same case-insensitive `page.create`/duplicate fixture in the browser OPFS worker and the Node semantic host. It compares public revision advancement, focus title and duplicate prevention; UUIDs, SQL rows and handles are excluded. The common independently-authored command resolver is `packages/graph-worker/src/portable-page-runtime.ts`. The current browser profile supports this portable slice only; unsupported editor commands remain outside this comparison rather than being proxied to Node.

## Phase 06 renderer evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. The baseline architecture guide identifies a worker-owned graph runtime, but no runnable pinned renderer adapter is present. `tests/fixtures/parity/render/stale-child-patch.scenario.json` exercises the independently authored revision-aware store through an explicit test double and reports `compatible: false`; no L5 claim is made.

## Phase 07 editor evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. No runnable upstream browser editor adapter is available. `tests/fixtures/parity/editor/enter-split.scenario.json` runs the independently authored semantic-intent controller against an explicit test double, reports `compatible: false`, and makes no L5 claim. The fixture's own name is now historical: it encodes the pre-Phase-07 contract in which an unmodified `Enter` splits a block, while the shipped editor adds a line inside the block and commits with `Ctrl+Enter` — the accepted deviation `TESSERA-RICH-BLOCK-KEYBOARD` in `docs/VERIFICATION-LEDGER.md`. The fixture is retained to keep the comparison provenance visible, not because the split behavior is still expected; `tests/e2e/editor.spec.ts`, `tests/e2e/working-editor.spec.ts` and `tests/desktop/cross-shell.spec.ts` assert the shipped contract.

## Phase 08 import/export evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. The pinned Markdown syntax guide defines the surface; no runnable upstream import/export adapter is available. `tests/fixtures/parity/import-export/reference-round-trip.scenario.json` uses an explicit test double and reports `compatible: false`.

## Phase 09 search evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. No runnable upstream search adapter is available. `tests/fixtures/parity/search/keyword.scenario.json` uses an explicit test double and reports `compatible: false`.

## Phase 09 graph projection evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. No runnable upstream graph-projection adapter is available; upstream has no canonical bounded-neighborhood projection contract. `tests/fixtures/parity/graph-projection/bounded-neighborhood.scenario.json` exercises the independently authored `projectGraph` bounded neighborhood through an explicit test double and reports `compatible: false`; no parity claim is made.

## Phase 09/11 desktop/CLI runtime evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. This is a documented non-equivalence boundary: the desktop/CLI control plane (one-writer graph daemon, authenticated graph-bound routes, server list, health/events/shutdown control routes, CLI client, SQLite-consistent backup/restore) is a local transport/runtime layer with no canonical upstream counterpart, so no executable pinned upstream daemon/CLI adapter exists. `tests/parity/desktop-cli-runtime.test.ts` executes `tests/fixtures/parity/runtime/semantic-invoke.scenario.json` through an explicit `test-double` reference and reports `compatible: false` (`evidence: test-double`); no L-parity claim is made.

**Non-executable roadmap exit.** The Phase 11 roadmap exit `desktop/CLI control plane` is recorded as non-executable: upstream Logseq has no runnable pinned-upstream daemon/CLI control-plane adapter (no standalone server-list route, authenticated graph-bound control routes, or CLI client that can be differential-tested against a pinned checkout), the same class of blocker as the import/export and parser-oracle exits. The bounded behavior is covered locally and independently without weakening the failed parity report: BDD `@desktop-cli-runtime` (reuse, stale takeover, semantic-invoke rejection, restorable backup, server list, daemon health, CLI restore — 7 scenarios/23 steps green), `tests/unit/desktop-route-surface.test.ts` (server list, health/events/shutdown routes, CLI surface, end-to-end backup/restore, raw-handle-free invariant), `tests/property/desktop-route-safety.test.ts` (CLI and control routes never mutate the graph and never expose a raw handle across arbitrary call sequences), plus the existing `tests/unit/desktop-cli-runtime.test.ts`, `tests/unit/desktop-host.test.ts` (authenticated-route/403), `tests/unit/backup.test.ts` and `tests/unit/desktop-daemon-events.test.ts`.

## Phase 10 plugin evidence

Baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. The pinned upstream [`libs/src/LSPlugin.ts`](https://github.com/logseq/logseq/blob/be800f171172c259d4dd942346e4d247a0783738/libs/src/LSPlugin.ts) defines `IDBProxy.q`, `customQuery`, `datascriptQuery`, `onChanged`; semantic `IEditorProxy` block methods; and an executable command registry. It also defines the command placements targeted by this bounded facade. The TypeScript implementation is independently authored around injected semantic ports, does not import a database package, projects public UUID-addressed facts, and catches post-commit handler failures without changing the already committed operation.

`tests/fixtures/parity/plugins/command-execution.scenario.json` is validated by the shared compatibility scenario schema and executed through the plugin host candidate against an explicit test double. Pinned executable upstream adapter: **UNAVAILABLE** — reports set `compatible: false`; no upstream parity claim is made.

**Non-executable roadmap exit.** The Phase 10 roadmap exit `compatibility test plugin` is recorded as non-executable: upstream's plugin surface is a browser-facing `IDBProxy`/`IEditorProxy`/command registry (`libs/src/LSPlugin.ts`), not a standalone differential harness that can run against a pinned checkout on this host (the same class of blocker as `docs/logseq-markdown-syntax.md` import/export and `UPSTREAM_PARSER_ORACLE_MISSING`). `tests/fixtures/parity/plugins/command-execution.scenario.json` plus the plugin parity test double therefore remain the bounded evidence for this exit, alongside the candidate BDD/unit/property coverage (`tests/bdd/features/plugins.feature`, `tests/unit/plugin-app-slots.test.ts`, `tests/unit/plugin-host.test.ts`, `tests/property/plugin-safety.test.ts`).

## 2026-09-29 Parity oracles and local environment

Follow-up record for `restore-upstream-parity-oracles`. The pinned checkout
`be800f171172c259d4dd942346e4d247a0783738` is provisioned in the ignored `.reference/logseq`.
To execute the reference side on this host the operator approved user-scoped mitigations for a
corporate MITM root that breaks outbound TLS revocation:

- User-scoped PKCS12 truststore (`user-bb-truststore.p12`) plus `-Dcom.sun.net.ssl.checkRevocation=false`
  let native `bb` resolve its `:pods {clj-kondo/clj-kondo}` metadata once; the pod is cached
  under `~/.babashka/pods` and the DB-side runtime then works offline.
- `GIT_SSL_CAINFO=sberca-user-bb.pem` lets `git` clone the pinned `deps.edn` git deps
  (`logseq/datascript`, `lambdaisland/glogi`) into `~/.gitlibs`.
- These are process/worktree-local settings, not global trust changes; see
  `openspec/changes/restore-upstream-parity-oracles/evidence/`.

Provisioning step for the oracle copies (reproducible on any populated checkout at the pinned
SHA with normal TLS):

```text
# db-side oracle (canonical + checkout runtime)
cp tests/fixtures/parity/oracles/tessera_phase04_oracle.cljs \
   .reference/logseq/deps/db/script/tessera_phase04_oracle.cljs
# parser-side oracle (blocked; see below) would copy the same way into
# .reference/logseq/deps/graph-parser/script/tessera_parser_oracle.cljs
```

DB-side Phase 04 differential evidence is reproducible on this host:
`tests/parity/properties-classes.test.ts` and `tests/parity/tasks-journals.test.ts` pass against
the independently authored `tessera_phase04_oracle.cljs` with `compatible: true` and
`evidence: upstream-execution`. The oracle builds a journal for 2026-09-20 via
`sqlite-build/create-blocks`, checks day-canonical identity with `db/get-journal-page-by-day`,
preserves a numeric `:user.property/rating` value, and observes `:logseq.property/status.doing`
and the build-time class-cycle rejection.

The `deps/graph-parser` parser-oracle path is NOT reproducible here: native `bb`'s Maven
(aether) resolver ignores `-Djavax.net.ssl.trustStore`, so each unresolved transitive Maven
descriptor reaches `repo1.maven.org` and fails PKIX. A manual `.m2` prefetch (per operator
direction) advanced through `cljs-bean`, `promesa`, `rewrite-edn`, `baldr`, `tools.reader`,
`spec.alpha`, `core.specs.alpha`, `transit-clj`, `jackson-core`, `msgpack-core`, `ordered`,
`datascript-transit`, `transit-cljs`, `persistent-sorted-set`, `extend-clj` plus parent poms,
but the graph does not close (e.g. `jaxb-api` &rarr; `jaxb-api-parent`) and the fetch loop hit
its iteration limit. `tests/parity/parser-references.test.ts` therefore still reports
`UPSTREAM_PARSER_ORACLE_MISSING`. Authoring the parser oracle unexecuted would risk emitting
unvalidated reference output, so this is recorded as an environment blocker rather than an
output claim; it is not relabelled as compatibility evidence.

## Phase 12/13 ordered sync and remote semantic API evidence

Pinned baseline inspected: `upstream/baseline.json`, commit `be800f171172c259d4dd942346e4d247a0783738`, status `PINNED`. The baseline's `referenceDocs` list does not include any sync, RTC or remote-HTTP API reference. The provisioned checkout `.reference/logseq` was inspected as behavioral evidence only; no implementation was copied or transliterated.

Upstream sync is a closed realtime service surface, not a standalone differential harness. Executable bounded evidence is limited to the protocol *shape*: `src/test/frontend/worker/sync/util_test.cljs` pins `logseq.common.version/revision` as the `client-revision` on a `:sync/tx-batch` HTTP request that already carries `:t-before` and `:txs`; `src/main/frontend/worker/sync/util.cljs` and `upload.cljs` reference `:sync/tx-batch`, `:sync/pull` and `:sync/snapshot-up`/`snapshot-download` against a GraphQL backend. That `:sync/tx-batch` field set (`t-before` + `txs` + client revision) agrees with Tessera's ordered-batch wire shape (`t-before`, `txs`, and `clientRevision` on the sync-protocol `tx/batch` message), so the ordering contract lines up. The upstream sync service itself (a hosted GraphQL backend) is not runnable locally as a bounded differential harness, so Tessera reports no behavioural parity claim. `tests/parity/sync.test.ts` executes the `sync-stale-retry` fixture against the TS candidate and an explicit test double and reports `compatible: false` with `evidence: test-double`; the independent ordered-batch/stale-rebase/pre-sence behaviour is covered by `tests/bdd/features/sync.feature` and `tests/property/sync-convergence.test.ts` (candidate evidence only).

No upstream remote *semantic HTTP API* analogue to Tessera's remote semantic operation gate exists in the pinned baseline or the checkout. Tessera's `packages/remote-api` (`createRemoteApi`) is a Tessera-specific fail-closed boundary that delegates only to the injected graph-worker port, validates per-operation schemas, consults auth hooks and exposes bounded observability without secrets; there is no canonical upstream counterpart to differential-test. `tests/parity/remote-api.test.ts` executes the `api-reject-raw` fixture against the TS candidate and an explicit test double and reports `compatible: false` with `evidence: test-double`; the fail-closed raw-denial/schema/scope/E2EE/observability behaviour is covered by `tests/bdd/features/remote-api.feature`, `tests/unit/remote-api.test.ts` and `tests/property/remote-api.test.ts` (candidate evidence only).

## Phase 13 remote semantic HTTP transport evidence (2026-10-07)

Phase 13 added the versioned HTTP packaging surface for the existing fail-closed semantic gate: `createRemoteApiServer` (`packages/remote-api/src/http.ts`) exposes `POST /api/v1/graph` and `GET /api/v1/openapi.json` over `node:http`, delegating only to `createRemoteApi.invoke` and never exposing a raw datom path; `remoteSemanticOpenApi` (`packages/remote-api/src/openapi.ts`) is the served contract. Upstream remains non-executable: there is no canonical upstream remote semantic HTTP API analogue (recorded above), so `tests/parity/remote-api.test.ts` retains `compatible: false` (`evidence: test-double`) and is never relabelled as upstream execution. The HTTP transport's fail-closed boundary is covered by candidate-only evidence: BDD `@remote-api` (10 scenarios/40 steps, includes the versioned-route/raw-denial/oversized/OpenAPI scenarios), `tests/unit/remote-api-http.test.ts`, `tests/contract/remote-api-openapi.test.ts` and `tests/property/remote-api-http.test.ts`. The `api-reject-raw` parity fixture and the OpenAPI contract assertion both pin that no raw datom write endpoint is advertised.

## Phase 14 rich block editor core evidence (2026-10-07)

Phase 14 added a narrow J01 contract delta over the Phase 07 rich-block-editor implementation, entirely within `packages/domain/src/rich-document.ts` (the canonical `RichDocument` codec) plus its unit/BDD/parity tests. The delta makes unknown/future rich node kinds persist **opaque** (verbatim) through `parseRichDocument`/`richDocumentToString`, pins a core-codec lossless round-trip contract, pins editor logical selection by block UUID + plain-text position (never a DOM index), and adds an explicit contract that inner list markers and code fences remain block content (never graph blocks). Upstream remains non-executable: upstream Logseq rich-block editing is CodeMirror/plain-text with Enter-split — the same gap already recorded as the Phase 07 D6 deviation — so no runnable pinned-upstream rich-block adapter exists on this host. `tests/parity/editor-ui.test.ts` therefore retains `compatible: false` (`evidence: test-double`) and is never relabelled as upstream execution. The opaque/lossless/selection contract behaviour is covered by candidate-only evidence: BDD `@phase-14` (4 scenarios/13 steps), `tests/unit/rich-opaque.test.ts`, `tests/unit/rich-roundtrip.test.ts` and `tests/unit/editor-selection-mapping.test.ts`. The known-node-structural-validation preservation (non-doc root, out-of-range heading, columns>24 still reject) is pinned in `tests/unit/rich-document-schema.test.ts` and `tests/unit/editor-authority.test.ts`.

## Desktop web-engine mitigation for the cross-shell acceptance (2026-10-07)

What changed: `tests/desktop/cross-shell.spec.ts` no longer asks Playwright for its bundled Chromium. It resolves
a channel from `TESSERA_BROWSER_CHANNEL` (default `msedge`, documented in `.env.example`), passes it to
`chromium.launch({ channel })`, and prints `cross-shell web engine channel: <channel> (engine version …)` from the
launched `browser.version()`, so every run names the engine that actually executed. The environment condition
behind the recorded gate is unchanged and was re-confirmed rather than trusted: `%LOCALAPPDATA%\ms-playwright`
contains only `.links` under a corporate MITM proxy that blocks the download. The precedent for using an installed
browser instead of a downloadable one is `playwright.config.ts`, which pins `use.channel: "msedge"` for `tests/e2e`
directly — that config does not read `TESSERA_BROWSER_CHANNEL` and this change did not modify it, so the new
variable affects only `tests/desktop/cross-shell.spec.ts`.

Why the comparison stays honest: the acceptance compares the Electron shell against a web page, and Electron *is*
a Chromium build, so driving the web side with installed Edge keeps both sides inside the Chromium family. The
scenario asserts public outcomes through the same `/local/editor` read in both shells — normalized block
content/parent/page membership without UUIDs, collapse revision equality, full-state deep equality and exported
Markdown compared as exactly equal UTF-8 text (`readFileSync(…, 'utf8')` plus strict string equality, which is what
the scenario asserts rather than a raw byte compare) — so substituting the engine changes nothing that it compares,
and it created **no** parity evidence: `tests/parity/editor-ui.test.ts` still reports `compatible: false`
(`evidence: test-double`) and no upstream adapter became executable.

Override path: set `TESSERA_BROWSER_CHANNEL=chromium` to force the bundled engine once
`pnpm exec playwright install chromium` succeeds, or point the variable at another installed Chromium-family build.
There is deliberately no fallback and no skip: an unresolvable or misspelled channel fails the test loudly (verified
with `TESSERA_BROWSER_CHANNEL=tessera-no-such-engine`, which exits non-zero reporting
`browserType.launch: Unsupported chromium channel "tessera-no-such-engine"` and `1 failed`). Closing this gate closes
a host limitation recorded since task 7.3; it does not close an upstream-exit gate, and the Phase 08 and Phase 10–14
non-executable exits stay open and unrelabelled.

## Historical carrier close-out (2026-10-07)

On 2026-10-07 the operator closed every remaining active historical change outside Phase 14 by
operator archival decisions (each in `evidence/operator-archival-decision-2026-10-07.md` under the
archived change): `fix-global-spec-validation`, `complete-roadmap-features` (overturns task 9.3
"keep ACTIVE"), `working-editor` (3.1 completed), `electron-desktop-client` (5.2 completed), and
`restore-upstream-parity-oracles` (operator exception — see the 2026-09-29 record above). For the
parity-oracles change, the DB half was archived with its real `compatible: true` /
`upstream-execution` record intact, `--skip-specs` avoided syncing the unfulfilled "Pinned parser
reference oracle" requirement into the main `compatibility-oracle` spec, and the parser half remains
recorded as an environment blocker (`UPSTREAM_PARSER_ORACLE_MISSING`) rather than relabelled. The two
environment gates — `UPSTREAM_PARSER_ORACLE_MISSING` and the desktop `cross-shell.spec.ts` chromium
blocker — remain open after close-out and are not marked resolved; closing a change is not
upstream-execution evidence for its phase.


## Individual own-content folding — 2026-10-12

`TESSERA-INDIVIDUAL-BLOCK-FOLDING` is an explicit local product extension, not a mapping of Logseq `:block/collapsed?`. The pinned outliner `collapse-expand-blocks-op` provenance above establishes subtree collapse only; the existing `TESSERA-LOCAL-COLLAPSE` decision and left tree controls stay unchanged. The new `apps/web/src/block-content-folding.ts` derives a safe first logical row from the validated canonical document, `block-content-view.tsx` measures actual read width and owns the right content button, and `main.tsx` supplies independent UUID preferences plus full editing/fullscreen overrides. `session.ts` extends session v1 with optional local `foldedBlocks`, preserving old-field absence.

Graph writes remain semantic commands through the existing client/worker. Pure own toggles emit none. The bounded UI repairs retain rejected pass-end drafts without replacing newer input and prevent untouched editor initialization from persisting a normalized document; editor-core, canonical schema and graph command semantics remain unchanged. Supported formatting follows the archived rich-save-boundary D1 decision.

Acceptance mapping is `openspec/changes/add-individual-block-folding/evidence/scenario-map.md`: 41 normative BDD scenarios address exact shipped browser checks, alongside unit/property invariants. Final candidate browser regression is 76/76 and full verification is 472/472; existing parity is 36/36. These do not constitute new L5 pinned-upstream browser equivalence: the editor adapter remains unavailable and its declared test-double `compatible:false` is untouched. See the active change's final run/verification evidence for BDD and fresh POST status.


Final-row accepted source: full verify472, browser76 (22own), complete BDD190scenarios836steps, existing parity36, strict OpenSpec24/build PASS. Supplementary empty-confirmation, whitespace and multiline-inline fixes preserve prior worker/schema/editor-core/graph contracts. Each independent FAIL and regression-first RED is retained; cancelled final-whitespace-bdd.txt is not acceptance. New behavior remains a candidate product extension, not pinned browser L5 equivalence.


### Individual content folding — primary transfer, 2026-10-13

The source implementation is imported into the primary checkout with dependency/configuration/skill changes preserved, followed by a bounded repair restoring the unchanged standing foreign-commit confirmation contract. Historical41-case mapping remains at `openspec/changes/integrate-individual-block-folding/evidence/source-change/evidence/scenario-map.md`; current42-case mapping is that carrier's `evidence/scenario-map.md`, and updated-dependency outcomes are in `evidence/verification-summary.md`. Earlier source-worktree paths describe original provenance. No upstream source, baseline, worker/editor-core/schema, tree behavior or declared test-double qualification changes.

### Workspace sections — 2026-10-14

`TESSERA-WORKSPACE-SECTIONS` is a local DB-graph product extension: the activity bar selects Journal, Projects or Knowledge Base by click/keyboard; hover only describes the link. `workspace-sections.ts` defines immutable section adapters and generation cancellation, `workspace-navigation.ts` serializes acknowledged leave, `router.ts` applies that guard to first-party links/history, and `workspace-view-state.ts` stores bounded optional view preferences without entity or draft content. Existing semantic content/settle commands and the single session draft carrier remain authoritative. Projects is explicitly unavailable until its domain provider exists; no project graph model or public plugin API is claimed.

`tests/parity/workspace-navigation-graph.test.ts` executes candidate and pinned upstream DB fixtures independently with matching page/block UUIDs and content, checking unchanged canonical entities after read-only view choices; candidate also checks all graph facts. Reference provenance is `upstream/baseline.json` at `be800f171172c259d4dd942346e4d247a0783738`, executed through `scripts/run-pinned-upstream.mjs` and Logseq's DB test helper/outliner. This does not claim Logseq implements Tessera section URLs. Existing editor test-double `compatible:false` qualification is unchanged. Active change evidence records actual commands, failed attempts, reviews and the two generated predecessor screenshot overwrites without relabeling historical hashes.

## Trusted outliner composition — 2026-10-14

`add-project-journal-composition` adds a worker/domain-only semantic prepare/commit boundary in the public outliner service. Candidate state is isolated; structural methods retain their algorithms/order ownership, and a single commit combines their generated facts with validated typed metadata. The existing history lane now stores exact owned value-set patches, refuses conflicting foreign work, retains explicit system facts and preserves stacks on persistence failure. No renderer/RPC/raw-write capability or second graph authority is introduced.

Independent executable source evidence is `tests/fixtures/parity/project-journal-composition/native_oracle.cljs`: pinned `logseq.outliner.core/move-blocks!`, DB builder, `datascript.core/transact!` and entity/reverse-parent reads. All five fixture user UUID/content/parent/page/ordered-children observables are compared after a native subtree move and multi-entity title edit; opaque order tokens are normalized to membership order. Native listeners show one move and one multi-entity edit. Candidate operationId, retained system metadata and inverse-conflict policy are qualified product extensions. Existing structural fixture test-double comparisons remain unchanged and compatible:false; no native creation/history parity beyond these observables is claimed.


## Project/event domain admission — 2026-10-14

The new reference adapter tests/fixtures/parity/project-journal-identity/native_oracle.cljs calls pinned Logseq DB build/create-blocks and logseq.outliner.property/batch-set-property! plus remove-block-property!. The native custom property has :node type and :many cardinality. A mapped event page, two target pages and one body retain UUID/text/page ownership through duplicate links, exact one-target replacement and removal. Schema IDs/names and Tessera notes field container shape are explicitly not normalized as native equivalence; snapshots compare mapped user identities/content and sorted typed reference UUID sets only. The baseline-only test passed before new planner production. Actual second parity case applies future pure plans through the independently closed composition API and remains capability RED until the new API is present. Reserved project/event classes, calendar validation, naming and conversions are product extensions.

The unchanged legacy semantic-services property.set many path appends values, confirmed by a real in-memory-worker diagnostic retained under domain evidence/legacy-many-set-observation.ts/log. This does not certify a new planner or justify changing old behavior implicitly. Exact desired-set diffs belong to the new trusted domain planner.


### Shared project/journal runtime — 2026-10-15

`tests/parity/project-journal-runtime.test.ts` independently executes the frozen project-journal identity native oracle against pinned Logseq, comparing mapped user page/block UUIDs, text, body page ownership and typed reference sets at five stages. Runtime-only graph identity, receipts, project/event registry, field containers, recording/date roles and task controls are qualified product extensions. Existing compatible:false test-double evidence is unchanged. `tests/e2e/project-journal-worker.spec.ts` separately runs actual SQLite WASM/OPFS adoption, shared event queries, close/reopen and replay in the browser; Node SQLite adapter tests are not described as WASM execution.

### Domain title namespace repair

Independent domainPOST found toLowerCase didnot preserve current executePageCreate localeCompare accent equivalences for Σ/ς and NFC/NFD Café. This is current Tessera semanticlookup evidence, not pinned native nameequivalence. A required validated titles.equal port in domain context now drives ordinaryprojectcollision and eventcanonicalsuffix checks; worker adapter must bind its existing lookup semantics in the runtimephase. Domain has no Intl effects and no Unicode-specific exception. ActualregressionRED, freshPRE, preservation and final538-test qualification remain in active domain evidence.


## Private workspace query fact columns — 2026-10-15

`repair-project-journal-query-budget` changes only the worker private fixed-query input projection in `packages/graph-worker/src/workspace-queries.ts`: literal attribute dependencies come from its trusted structured clauses, including nested negatives and legacy day roots. Existing Datalog selects rows at unchanged budgets; full immutable scan/snapshot still owns metadata and rich content. Public arbitrary query engine, upstream mapping, schemas and mutation paths are unchanged. Concrete volume evidence is product workload coverage, not new upstream performance certification.


## Shared project/journal UI mapping — 2026-10-15

`add-project-tree-and-shared-journal` is the DB-graph product decision for groups/projects/initiatives, dated meeting/task/note reference views and universal field presentation. The UI reads the independently closed runtime projections and sends only semantic domain commands. Canonical ordinary-page titles and UUID/block ownership remain the source for Knowledge; project/general date links are references, not alias copies. These layout, capture/recovery, date-role and route choices are candidate product behavior, not upstream visual equivalence.

`project-journals.feature` retains its exact60declarations/71examples. Real-file runtime-backed browser bindings qualify their response adapter explicitly; native Electron PJ37 opens persisted data independently. Separate same-origin HTTP web tests, packaged Electron restart/close/cross-shell tests and actual SQLite WASM/OPFS worker tests cover their respective transports; the React UI still uses HTTP and is not presented as an OPFS switch. Pinned native mapped identity/reference/outliner tests retain their original observable limits and unchanged upstream commit. Final aggregate command counts and lifecycle review belong in the verification ledger after actual completion.

## Rich editor sections01+04 (2026-11-05)

Pinned upstream remains `be800f171172c259d4dd942346e4d247a0783738`. Editable section UX and per-summary Heading1–6 are Tessera product extensions; they are not claimed as native Logseq section parity.

| Reference source | Observed contract / independent evidence |
|---|---|
| `deps/outliner/src/logseq/outliner/core.cljs` (`save-block!`) | Semantic text update preserves block UUID, parent/page membership and sibling order; independently called by the new native fixture adapter. |
| `src/main/frontend/worker/undo_redo.cljs` (`undo`) | Actual worker history reversal restores prior graph content; no manually inverted transaction is labelled undo. |
| `src/main/frontend/worker/sync/apply_txs.cljs` (`apply-history-action!`, local-tx enqueue) | Real SQLite client-op history application used by native fixture worker setup. |
| `src/test/frontend/worker/undo_redo_test.cljs` | Executability reference:29 tests167 assertions pass unchanged on pinned sources; test setup informed the independently authored adapter. |
| `tests/fixtures/parity/rich-editor-section/native_oracle.cljs` | New independent adapter compares before/update/actual-undo projections and one commit per operation, preserving each engine's own opaque order tokens. |

Native adapter is compiled with pinned Shadow/Clojure dependencies and portable Java21, with upstream source/config read-only. The [Shadow CLI configuration contract](https://shadow-cljs.github.io/docs/UsersGuide.html#_overriding_from_the_cli) merges overrides into the selected existing build; build output/cache stay in ignored reference directories. Pure fixtures and candidate-only section tests are qualified separately from this executable differential.

## Rich block tables stage1 (2026-11-12)

`add-rich-block-tables-stage-1` is a Tessera product extension on pinned upstream `be800f171172c259d4dd942346e4d247a0783738`. The operator explicitly chose to preserve a valid empty table after leaving its block. `hasRichTableContent` therefore excludes that structure from empty-leaf deletion in the UI and portable worker; text-only blocks, empty sections, descendants and meaningful metadata retain their existing contracts.

The implementation uses the installed Tiptap/ProseMirror table schema, cell selection, history and list commands as editor dependencies. Native library defaults and private view metadata are removed at the existing canonical boundary; unknown descendants remain opaque. No upstream implementation was copied or transliterated.

`tests/parity/rich-block-tables.test.ts` reuses the independently authored, pinned Shadow native oracle with a new table graph fixture. Actual native `save-block!`/worker Undo are compared against candidate semantic content commands for projected content, UUID bijection, tree membership, sibling order, one commit and actual Undo. Its provenance verifies source/compiled hashes. This establishes shared graph behavior; it does not establish native table editing, clipboard, rich interchange or visual parity. References are additionally checked through the real candidate authoritative reference projection and unchanged pinned parser/reference parity suites.

Rich table editing, HTML/GFM round-trips, keyboard/clipboard interaction, responsive controls, resize and empty-table persistence have separate candidate-only unit/property/contract, real-browser and isolated Electron evidence under `openspec/changes/add-rich-block-tables-stage-1/evidence`. Performance diagnostics retain failures and raw samples; they do not replace the unchanged final acceptance budgets or final lifecycle gates.

The existing public editor snapshot's200000-character projection bound also applies to a block containing a table. RBT15 regressions exposed rejection after a graph commit; a supplemental independent PRE approved checking this unchanged bound before worker insert/set/settle writes and before clipboard dispatch. This is contract preservation, not a native table-limit claim or a protocol increase. Native-keydown and mount profiles additionally justify avoiding updates of hidden formatting controls and memoizing unchanged reader projections; neither cache owns graph state.
# Rich block table views — stage 2

`add-rich-block-tables-stage-2` extends the accepted candidate-only rich-table editing deviation: stable saved whole-row sorting, local filters/visibility, and semantic header pinning. The pinned Logseq commit remains `be800f171172c259d4dd942346e4d247a0783738`; this change does not claim an executable upstream rich-table UI oracle. `tests/parity/rich-block-table-views.test.ts` uses the existing independently authored native worker oracle to compare graph identity, atomic content updates, ordering and Undo, with the canonical table text projection in `tests/fixtures/parity/rich-table-views/graph.json`. Personal presentation and rich permutations are independently asserted in unit/property/native editor/UI tests. Property seeds 20261120–20261123 are fixed. No upstream implementation was copied or translated.


Stage2 validation repair: the renderer reuses section validation only for a runtime-checked complete native row permutation of a fully validated immutable base, with weak one-use proof and unchanged full validation fallback. This is a candidate renderer optimization, not an upstream behavioral claim or graph mutation authority. Evidence: openspec/changes/archive/2026-11-13-add-rich-block-tables-stage-2/evidence/pre-native-validation-review.json and native-validation-focused-v2.txt.

## Contextual rich-table view controls

`relocate-rich-table-view-controls` keeps the stage2 domain sorting, local preference envelope and native worker oracle unchanged. Its pane-scoped portal, clipping, pure placement and recoverable form session are candidate-only product behavior. `tests/unit/rich-table-view-placement.test.ts` and fixed-seed property cases verify the geometry; real browser and isolated Electron fixtures verify editing, reading, focus and lifecycle. The session accessor exposes existing preference Entry identity/lineage through an ephemeral WeakMap identifier and serializes no new field. No upstream UI parity is claimed and no upstream implementation was copied. The retained rich-table graph/Undo parity suites continue to use pinned Logseq be800f171172c259d4dd942346e4d247a0783738.

`fix-rich-table-view-panel-space` uses the full visible window to place the settings above the table and measures the form's natural size independently of its scroll viewport. A temporary stylesheet adds space before the owned table when needed and is removed on close. The real browser regression samples the form for at least 150 frames and 2.5 seconds, and isolated Electron tests verify table position and persistence across restart. This layout is candidate-only behavior. Graph and Undo comparisons continue to use the pinned Logseq oracle.
