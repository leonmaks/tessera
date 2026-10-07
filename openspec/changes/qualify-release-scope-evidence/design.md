# Design

## Context

See `proposal.md — Why` for motivation. Design-relevant current state:

- `playwright.config.ts` (`pnpm test:e2e`, 13 passed / 1 skipped on this host) runs with
  `use.channel: "msedge"`. The e2e suite therefore never needs a Playwright-downloaded engine, and its
  global setup only starts a Vite server — there is no skip-on-missing-browser path.
- `playwright.electron.config.ts` (`pnpm test:desktop`) declares `use: { trace }` only, and
  `tests/desktop/cross-shell.spec.ts` launches the web half with `chromium.launch()` (no channel). On this
  host `%LOCALAPPDATA%\ms-playwright` contains only `.links`, and the browser download is proxy-blocked, so
  the launch throws and `@electron-desktop` BDD acceptance plus `pnpm test:desktop` stay red.
- `tests/desktop/client.spec.ts` does not need a web engine at all (Electron + packaged `Tessera.exe`), which
  is why the desktop suite reports 9 passed / 1 failed rather than a total failure.
- `docs/COMPATIBILITY-MATRIX.md` defines the L0–L8 release gates but its qualification note is dated
  2026-09-15 and its per-phase sections stop at Phase 09; `docs/VERIFICATION-LEDGER.md` is the newer,
  authoritative evidence record (three real `upstream-execution` rows, one named deviation).
- Phase control: `ACTIVE_PHASE: 14` names an archived change, so the machine gate has nothing runnable to
  audit. `scripts/phase-quality-gate.mjs` accepts `CONTROL` as a phase value with a DeepSeek policy for
  implementation, test/fix and review; the archived `harden-phase-gates` change is the precedent for
  `phase: "CONTROL"` evidence.
- CI (`ubuntu-latest`) runs `check:specs`, `check:boundaries`, `check:phase-gate`, `typecheck`, `test` only.
  Desktop/BDD/e2e suites are not part of CI, so this change cannot turn CI red or green.

## Goals / Non-Goals

**Goals:**

- One reproducible host command sequence in which the cross-shell acceptance actually executes both shells
  and compares them, on a host that will never get a Playwright-downloaded engine.
- Engine resolution that keeps the comparison honest: the web half must stay a Chromium-family engine, because
  the assertion under test is web shell vs Electron (Chromium) shell behaviour, not engine-portability.
- A single place where a reader can see, per compatibility level, what evidence was executed and what stays
  open.
- Re-arm phase control so the next edit has an active change with a valid PRE PASS.

**Non-Goals:**

- No new `upstream-execution` evidence. Closing the Chromium gate is a harness fix, not parity evidence.
- No unblocking of the parser oracle (`restore-parser-oracle` stays a blocked planning handoff) and no
  attempt to close the non-executable Phase 08/10–14 exits by relabelling them.
- No product code, no schema/protocol change, no new test framework or abstraction layer.
- No change to CI job composition.

## Decisions

### D1 — Resolve the web engine by Playwright *channel*, defaulting to `msedge`

`tests/desktop/cross-shell.spec.ts` reads `TESSERA_BROWSER_CHANNEL` and launches
`chromium.launch({ channel })` with the default `msedge`; the resolved channel is written to the run output
so the evidence names the engine that actually ran.

- Why over `executablePath` to a hardcoded system binary: absolute vendor paths differ per machine and rot
  silently; Playwright channels already model "installed engine of this family".
- Why over installing bundled Chromium: the download is proxy-blocked (the recorded root cause), and the
  mitigation must not depend on operator network state.
- Why over Firefox/WebKit: different engine families would compare against a non-Chromium shell and change
  what the assertion proves. Edge keeps the same engine family as the Electron shell and matches the proven
  `tests/e2e` precedent on this host.
- Env override exists so a host that does have a Playwright engine can run `TESSERA_BROWSER_CHANNEL=chromium`
  without touching test source (spec scenario "Operator selects another engine").

### D2 — Resolution lives at the launch site, not in `playwright.electron.config.ts`

`use.channel` in the config does not affect a direct `chromium.launch()` call, so putting it there would
produce a silent half-fix. Rejected. Two lines at the single call site beat a `tests/support` helper with one
consumer (AGENTS.md: no abstraction for one-time operations), so no helper module is created and no unit test
is invented for a constant default.

### D3 — Loud failure is the absence of a skip path

The spec's fail-loud scenario is satisfied structurally: no `test.skip`, `test.fixme` or
`test.skip({ description })` branch may be introduced around engine launch, so a missing engine propagates as
a launch error and a red run. Deliberately no new source-scanning checker for this: the existing boundary
checker covers imports, and a doc/pattern checker would be trivially satisfiable while adding machinery.
Enforcement is the review checklist plus the observable red→green transition in tasks.

### D4 — Release-scope record goes into `docs/COMPATIBILITY-MATRIX.md`, ledger keeps the run record

The matrix already owns the L0–L8 gate definitions, so the qualification table (level → strongest executed
evidence kind → fixtures present → open exit gate) extends the document that declares the gates, replacing the
stale 2026-09-15 note and adding the missing Phase 10–14 sections. `docs/VERIFICATION-LEDGER.md` gains the
gate-run record for this change; `docs/source-map.md` gains the engine-mitigation record next to the existing
babashka/Maven mitigations. Creating `docs/RELEASE-SCOPE.md` was rejected: two documents would state the same
gates and drift again, which is exactly the defect being repaired.

Per-level evidence kinds are transcribed from **executed** parity outcomes as recorded in
`docs/VERIFICATION-LEDGER.md`, never from a static declaration grep. Declared provenance is only partial
evidence and is uneven across the corpus: only `tests/parity/query-engine.test.ts` literally declares
`evidence: "upstream-execution"` and asserts `compatible: true`, while `properties-classes.test.ts` and
`tasks-journals.test.ts` establish upstream execution by exec'ing the pinned DB oracle through
`scripts/run-pinned-upstream.mjs` and comparing snapshots, with no such token in their source. Conversely
`tests/parity/parser-references.test.ts` does declare upstream execution statically yet cannot execute at all,
because `.reference/logseq/deps/graph-parser/script/tessera_parser_oracle.cljs` is absent — so a declaration
grep over-counts (four files) relative to the three rows the ledger can support. The transcription guard is
therefore "row matches the executed outcome of the named suite", checked against a recorded run, not against
source text. Only `properties-classes`, `tasks-journals` and `query-engine` may be recorded as
upstream-executed, and only while the parser route stays red.

### D5 — Phase control uses `ACTIVE_PHASE: CONTROL`

This change carries no roadmap-phase behaviour: it repairs a harness gate and evidence documentation across
phases. `CONTROL` is a legal phase value with a DeepSeek policy satisfied by the current model assignment, and
`harden-phase-gates` is the precedent. `NEXT_PHASE_ALLOWED` stays `false`; `BASE_COMMIT` freezes at
`c56fa661fcba44b92d22c64f9f51bae651ce9a40` before any edit.

**Authority and dependency direction.** Nothing here touches the graph authority: the graph worker remains the
sole mutable state owner, the cross-shell scenario drives the existing editor RPC (`block.*` semantic commands,
`block.content.set`) exactly as before, and no UI/plugin/CLI/handler path gains raw graph writes. Dependency
direction is unchanged — only test-harness and documentation files move.

**Transaction sequence.** No mutation path changes. From the renderer's observer perspective the sequence stays
one logical domain operation per user action with a monotonic revision, as already specified in
`transaction-engine` and `render-subscriptions`. The acceptance merely continues to assert revision equality
across collapse and full-state equality across shells.

**Failure / stale semantics.** No revisioned or distributed flow changes. The only new failure mode is
harness-level: unresolvable engine → launch error, non-zero exit, no skip; stale packaged-desktop artifact →
existing `client.spec.ts` behavior, and tasks pin a fresh `pnpm build:desktop` before the desktop run.

## Risks / Trade-offs

- [The engine fix exposes a genuine web↔desktop divergence previously masked by the environment blocker] →
  treat it as a real defect: stop, root-cause, and either fix inside the declared scope or record a stop
  condition in this change. Weakening or normalising the cross-shell assertions is forbidden.
- [Edge version drift changes behaviour independently of Tessera] → the resolved channel is printed per run;
  a drift-driven failure is attributed to environment after reproducing with `TESSERA_BROWSER_CHANNEL=chromium`
  on a host that has the pinned engine, and is recorded rather than patched away.
- [`msedge` becomes an undocumented implicit dependency for future hosts] → `.env.example` documents
  `TESSERA_BROWSER_CHANNEL` with the default and the override; `docs/source-map.md` records the host
  constraint next to the existing corporate-proxy mitigations.
- [Doc refresh silently inflates a claim] → every table row cites an executable artifact (parity file name or
  BDD tag) and keeps `compatible: false` where the executed report says so; POST review re-checks each row.
- [Cross-shell run depends on prebuilt desktop artifacts] → tasks order `pnpm build:desktop` (and
  `pnpm package:desktop` where `client.spec.ts` requires the packaged executable) before the desktop runs, so
  the green result is reproducible from a clean tree.

## Migration Plan

No deployment or data migration. Apply sequence: red baseline captured → engine resolution + env doc →
green desktop runs → documentation refresh → gates → POST review → archive. Rollback is reverting the
`tests/desktop/cross-shell.spec.ts` launch line plus the `.env.example` line, which restores the previous
behaviour and reopens the recorded environment gate; documentation rows revert with it.
