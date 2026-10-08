# Compatibility matrix

| Level | Scope | Release gate |
|---|---|---|
| L0 | storage + transaction invariants | required |
| L1 | graph/outliner | required |
| L2 | parser/import/export | required |
| L3 | properties/classes/tasks/journals | required |
| L4 | simple query + Datalog | required |
| L5 | editor interaction | required |
| L6 | plugin API subset | required for plugin-compatible release |
| L7 | RTC/sync | required for collaborative release |
| L8 | search/graph view/extended projections | required for feature-complete release |

For every row maintain a fixture count, upstream evidence, candidate test suite and known deviations. A known deviation must be explicit; it must never be silently normalized away.

## Release-scope record — 2026-10-07

This record states, per level, the strongest evidence kind actually executed on this host, so a reader can see
what a release may claim without reading the ledger. Every evidence kind below was transcribed from an executed
`pnpm test:parity` run (35 passed, 1 failed; the single failure is `tests/parity/parser-references.test.ts`
reporting `UPSTREAM_PARSER_ORACLE_MISSING`), from `docs/VERIFICATION-LEDGER.md`, and from the named-deviation
registry. Nothing here is a compatibility claim for a level whose strongest evidence is a test double.

| Level | Strongest executed evidence | Parity fixtures present | Candidate suite | Named deviations | Open exit gate |
|---|---|---|---|---|---|
| L0 storage + transactions | Test double (`compatible: false`) | `parity/transaction-engine/create-entity.scenario.json`, `parity/harness/canonical.json` | `tests/parity/transaction-engine.test.ts`, `tests/parity/harness.test.ts`, transaction/recovery units and property invariants | none recorded | runnable reference adapter; reopen/migration family coverage |
| L1 graph / outliner | Test double (`compatible: false`) | `parity/outliner/insert-after.scenario.json`, `parity/outliner/structural-commands.scenario.json` | `tests/parity/outliner.test.ts`, outliner BDD + command contracts, structural fast-check | none in the registry; Phase 02 records a bounded tombstone difference | full structural fixture execution against the pinned reference |
| L2 parser / import-export | Test double + source inspection — the parser differential route is authored and currently red | `parity/parser/page-and-code.scenario.json`, `parity/import-export/reference-round-trip.scenario.json` | `tests/parity/parser-references.test.ts` (fails: `UPSTREAM_PARSER_ORACLE_MISSING`), `tests/parity/import-export.test.ts`, parser/code-isolation property tests | none recorded | the pinned parser oracle (Maven/PKIX proxy blocker, carried by `restore-parser-oracle`); worker-mediated export transactions |
| L3 properties / classes / tasks / journals | **Upstream execution** for `properties-classes` and `tasks-journals`; test double for `properties` | `parity/phase04/db-observables.json`, `parity/properties/typed-number.scenario.json` | `tests/parity/properties-classes.test.ts`, `tests/parity/tasks-journals.test.ts`, `tests/parity/properties.test.ts`, typed property/task/journal units and BDD | none recorded | broader durable-worker corpus; the plain `properties` fixture still reports `compatible: false` |
| L3j journal-day titles — registered product-decision carve-out (row added 2026-10-09 by `add-journal-date-display-format`; the L3 row above keeps its own evidence state) | Candidate tests only — this is a product decision, not a parity target; no upstream execution was sought or claimed | none (intentionally: the deviation from DB-Logseq locale-named, renamable journal pages is registered, never normalized away) | `tests/unit/journal-runtime.test.ts`, `tests/unit/journal-date-format.test.ts`, settings codec v2 units + property invariants, Playwright `tests/e2e/journal.spec.ts`, BDD @journal (4 scenarios / 30 steps) | `TESSERA-JOURNAL-ISO-TITLE` — auto-generated read-only canonical `YYYY-MM-DD` stored titles with a persisted closed-registry display format and lazy legacy repair, where pinned DB-Logseq renders locale human titles and allows renaming | none open; any future move toward upstream journal-page naming requires an explicit OpenSpec product decision |
| L4 simple query + Datalog | **Upstream execution** for one bounded Datascript predicate fixture | `parity/query/basic.edn`, `parity/query/task-status.scenario.json` | `tests/parity/query-engine.test.ts`, query BDD, evaluator and pull contracts | none recorded | wider Datalog corpus and browser-versus-Node semantic equivalence |
| L5 editor interaction | Test double (`compatible: false`) | `parity/editor/enter-split.scenario.json` — a retired-contract fixture, see Phase 07 below | `tests/parity/editor-ui.test.ts`, Playwright `tests/e2e/editor.spec.ts` + `tests/e2e/working-editor.spec.ts`, desktop `tests/desktop/cross-shell.spec.ts`, editor BDD and controller units | `TESSERA-LOCAL-COLLAPSE`, `TESSERA-RICH-BLOCK-KEYBOARD` | executable editor comparison against a pinned upstream editor; the interior-edit observation recorded in the ledger |
| L6 plugin API subset | Test double (`compatible: false`) | `parity/plugins/command-execution.scenario.json` | `tests/parity/plugins.test.ts`, `@plugins` BDD, host/SDK and safety units | none recorded | compatibility plugin adapter — recorded non-executable in `docs/source-map.md` |
| L7 RTC / sync | Test double (`compatible: false`) | `parity/sync/stale-retry.scenario.json` | `tests/parity/sync.test.ts`, `@sync` BDD, `tests/property/sync-convergence.test.ts` | none recorded | upstream sync is a hosted service surface with no standalone differential harness — non-executable |
| L8 search / graph view / projections | Test double (`compatible: false`) | `parity/search/keyword.scenario.json`, `parity/graph-projection/bounded-neighborhood.scenario.json` | `tests/parity/search.test.ts`, `tests/parity/graph-projection.test.ts`, index/ordering property tests | none recorded | worker integration, provider bounds and any reference evidence |

Phases 11 and 13 (desktop/CLI runtime, remote semantic API) sit outside the L0–L8 ladder and are recorded in
their own sections below; both keep `compatible: false` on a test double and a non-executable roadmap exit.

Three rows carry real upstream execution (`properties-classes`, `tasks-journals`, `query-engine`). Every other
level keeps `compatible: false` / `evidence: test-double`, and no level is claimed compatible.

## Historical qualification note — 2026-09-15 (superseded by the record above)

Written before any upstream differential fixture was executed, and kept because it is the origin of the
zero-fixture wording that later phases repeat. At that date the local-hosted editor was functional and covered by
nine real browser scenarios plus SQLite worker restart tests; it was not a completed L5 compatibility release, and
a pinned upstream checkout had only just appeared under ignored `.reference/logseq`. Its sentence "L0–L8 each
currently have zero verified upstream parity fixtures" described 2026-09-15 only: three levels have since produced
executed upstream fixtures, as the record above shows. Historical phase sections below describe candidate progress,
not accepted release gates.


## Phase 00 status

Harness corpus: one synthetic canonical fixture, exercised by `tests/parity/harness.test.ts`; seven executable scenarios in `tests/bdd/features/harness.feature`. Baseline SHA is `be800f171172c259d4dd942346e4d247a0783738`. Reports distinguish test doubles from upstream execution and never claim compatibility for test doubles.

At the time this Phase 00 section was written, L0–L8 each had zero verified upstream parity fixtures, and no level was claimed compatible. That is no longer the current state — see the release-scope record above for which levels have since produced executed upstream fixtures — and no level is claimed compatible either way. The pre-existing outliner scenario is an unexecuted seed for Phase 02. No intentional Logseq semantic deviation was introduced; actual graph providers and source-backed parity evidence remain for later phases.

## Phase 01 status

L0 candidate corpus: one deterministic transaction fixture and 11 transaction/recovery/listener/pull contracts plus one fast-check sequence invariant. The fixture executes against the TypeScript SQLite candidate and a declared test double only. Pinned upstream graph execution is `UNAVAILABLE`; fixture reports set `compatible: false`. No L0 upstream compatibility is claimed.

## Phase 02 status

L1 candidate corpus: seven executable outliner BDD scenarios, four focused semantic-command contracts, one 30-run fast-check structural-sequence invariant, and two validated structural fixtures. The fixture reference is a declared test double and reports `compatible: false`; there is no runnable pinned upstream graph adapter. No L1 upstream compatibility is claimed. The only deliberate bounded difference is storage behavior: deleted blocks are tombstoned internally and omitted from the live outliner snapshot, enabling grouped undo without exposing a deleted anchor.

## Phase 03 status

L2 candidate corpus: three parser/reference BDD scenarios, four parser/reference contracts, one 100-run code-isolation property check, and one parser fixture. Its reference is an explicit test double; no runnable pinned upstream parser adapter is available and no L2 compatibility is claimed.

## Phase 04 status

L3 candidate corpus: three properties BDD scenarios, typed-property/class/task/journal contracts, and a typed-number fixture with explicit test-double provenance. No executable pinned upstream adapter is available; no L3 compatibility is claimed.

## Phase 05 status

L4 candidate corpus: Datalog/simple-query/pull contracts and query BDD scenarios. A bounded Datalog predicate over `tests/fixtures/parity/query/basic.edn` now executes against the pinned upstream SQLite/Datascript CLI and matches the candidate result. This is executable evidence for that fixture only; the wider Datalog corpus and browser-versus-Node semantic equivalence are still incomplete, so no full L4 compatibility claim is made.

## Phase 06 status

Renderer-subscription candidate corpus: revision/stale-child/duplicate-publication contracts, two BDD scenarios, one 100-run revision-order property check, and a stale-child fixture. The reference is an explicit test double; no pinned executable worker adapter is available and no L5 compatibility is claimed.

## Phase 07 status

L5 candidate corpus: semantic editor-controller contracts, two BDD scenarios, real Playwright browser scenarios in `tests/e2e/editor.spec.ts` and `tests/e2e/working-editor.spec.ts`, the desktop cross-shell acceptance in `tests/desktop/cross-shell.spec.ts`, and `tests/fixtures/parity/editor/enter-split.scenario.json`. That last fixture is a **retired-contract** fixture: it still encodes the pre-Phase-07 contract in which an unmodified `Enter` splits a block, which this product replaced with an intra-block newline plus `Ctrl+Enter` commit, registered as the named deviation `TESSERA-RICH-BLOCK-KEYBOARD`; `tests/parity/editor-ui.test.ts` compares against it only to keep the provenance explicit and reports `compatible: false`. The reference is an explicit test double; no pinned executable editor adapter is available and no L5 upstream compatibility is claimed. The other accepted deviation on this level is `TESSERA-LOCAL-COLLAPSE`.

## Phase 08 status

L2 candidate corpus: semantic Markdown/Org round-trip and bounds contracts, one BDD scenario, a 50-run property test, and a reference fixture. The reference is an explicit test double; no pinned executable import/export adapter is available and no upstream compatibility is claimed.

## Phase 09 status

L8 candidate corpus: incremental/rebuild keyword contracts, bounded graph projection, a 50-run ordering property, one BDD scenario and keyword fixture. The reference is an explicit test double; no upstream compatibility is claimed.

## Phase 10 status

L6 plugin API subset carried by `phase-10-plugin-compatibility`: host/SDK contracts, a plugin fixture, `@plugins` BDD (8/8 scenarios, 28/28 steps) and plugin safety units/properties (7/7). `tests/parity/plugins.test.ts` passes with `compatible: false` (`evidence: test-double`). The roadmap exit "compatibility test plugin" is recorded non-executable in `docs/source-map.md` — upstream's plugin surface is a browser-facing `IDBProxy`/`IEditorProxy`/command registry with no runnable pinned-upstream adapter on this host — so no L6 upstream compatibility is claimed.

## Phase 11 status

Desktop/CLI runtime carried by `phase-11-desktop-cli-runtime`: daemon/desktop lifecycle tests plus the desktop browser suite, `@desktop-cli-runtime` BDD (7/7 scenarios, 23/23 steps) and 10 unit/property tests, including raw-handle-free route safety enforced across arbitrary call sequences. `tests/parity/desktop-cli-runtime.test.ts` passes with `compatible: false` (`evidence: test-double`). The roadmap exit "desktop/CLI control plane" is recorded non-executable in `docs/source-map.md` (upstream Logseq has no server-list route, authenticated graph-bound control routes or CLI client to differentiate against), so no upstream compatibility is claimed.

## Phase 12 status

RTC/sync carried by `phase-12-rtc-sync` (`skip_specs`, zero deltas): `@sync` BDD (5/5 scenarios, 17/17 steps), sync runtime/convergence and worker tests (9/9). `tests/parity/sync.test.ts` passes with `compatible: false` (`evidence: test-double`). The roadmap exit is recorded non-executable in `docs/source-map.md`: upstream sync is a hosted realtime service surface rather than a standalone differential harness, so ordered-batch/stale-rebase/presence behavior stays candidate-only evidence.

## Phase 13 status

Remote semantic API carried by `phase-13-remote-api`: the versioned HTTP transport (`POST /api/v1/graph`, served OpenAPI contract) over the already-green fail-closed semantic gate; `@remote-api` BDD (10/10 scenarios, 40/40 steps) plus 18 unit/contract/property tests. `tests/parity/remote-api.test.ts` passes with `compatible: false` (`evidence: test-double`) and the OpenAPI-contract boundary assertion. The roadmap exit is reaffirmed non-executable in `docs/source-map.md` (no canonical upstream remote semantic HTTP analogue in the pinned baseline), so the delivered transport is candidate-only evidence.

## Phase 14 status

Rich block editor core carried by `phase-14-rich-block-editor-core` over the Phase 07 implementation: opaque retention of unknown rich nodes, lossless core-codec round-trip, logical selection mapping by block id plus plain-text position, and the rule that inner list markers and code fences stay block content. `@phase-14` BDD (4/4 scenarios, 13/13 steps) and 43 unit/contract tests; `tests/parity/editor-ui.test.ts` passes with `compatible: false` (`evidence: test-double`). The roadmap exit is recorded non-executable in `docs/source-map.md` (upstream rich-block editing is CodeMirror/plain-text with Enter-split, already the `TESSERA-RICH-BLOCK-KEYBOARD` deviation), so no upstream compatibility is claimed.

## Cross-phase release-scope qualification — 2026-10-07

`qualify-release-scope-evidence` (control phase, no product code) closed the last acceptance gate that was red
on this host for an environment reason — the desktop cross-shell case — and corrected the drift between this
document and the ledger. It closed no compatibility gate: `pnpm test:parity` is still red by the one recorded
`UPSTREAM_PARSER_ORACLE_MISSING` failure, which stays open below:

- the desktop cross-shell acceptance now resolves its web engine explicitly (`TESSERA_BROWSER_CHANNEL`,
  default `msedge`, printed together with the launched `browser.version()`) and fails loudly when no engine
  resolves instead of skipping. Executed: `pnpm test:desktop` 10 passed / 0 failed and `pnpm test:bdd`
  106 scenarios passed, where both were previously red on this host. Edge stays inside the Chromium family, so
  the web-versus-desktop comparison keeps its meaning; see `docs/source-map.md`.
- the frozen `editor-ui` main spec still required an unmodified `Enter` to split a block while every executable
  artifact asserted a line inside the block; the change carries the delta that retires that requirement and
  registers `TESSERA-RICH-BLOCK-KEYBOARD` in the ledger's named-deviation registry.
- `docs/DESKTOP.md` no longer tells users that Enter splits blocks.
- what did **not** change: `UPSTREAM_PARSER_ORACLE_MISSING` stays open with `pnpm test:parity` reporting exactly
  that one failure, the Phase 08 and Phase 10–14 exits stay non-executable open gates, and this qualification
  created no new upstream-execution evidence and relabelled nothing.

