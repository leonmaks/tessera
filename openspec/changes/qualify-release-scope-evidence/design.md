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
`chromium.launch({ channel })` with the default `msedge`; the resolved channel and the launched engine version
(`browser.version()`) are written to the run output so the evidence names and pins the engine that actually ran.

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
`docs/VERIFICATION-LEDGER.md`, never from a static declaration grep, because declared provenance is both
uneven and misleading in this corpus. Exactly two suites declare `evidence: "upstream-execution"` and assert
`compatible: true` in source (`tests/parity/query-engine.test.ts:29,36` and
`tests/parity/parser-references.test.ts:17,27`), but one of those two cannot execute at all — its oracle
`.reference/logseq/deps/graph-parser/script/tessera_parser_oracle.cljs` is absent — while the two DB-half
suites that *do* execute upstream (`properties-classes.test.ts`, `tasks-journals.test.ts`) carry no such token
and prove provenance only by exec'ing the pinned DB oracle through `scripts/run-pinned-upstream.mjs` and
comparing snapshots. A declaration grep therefore both over-counts (it lists the unexecutable parser suite)
and under-counts (it misses both DB suites), so it cannot be the guard at all. The guard is "row matches the
executed outcome of the named suite", checked against a recorded run. Only `properties-classes`,
`tasks-journals` and `query-engine` may be recorded as upstream-executed, and only while the parser route
stays red.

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

### D6 — Apply-time scope repair: the cross-shell driver is retargeted to the live editor surface

Task 2.1 made the scenario executable for the first time since it was environment-blocked, and it failed
inside the first shell at `await expect(blocks).toHaveCount(2)` after `Enter` — `cross-shell.spec.ts:16`,
`Expected: 2 / Received: 1`, with the whole run transcript recorded in
`evidence/apply-run-2026-10-07.md`. Evidence that this is a stale harness assumption, **not** a web↔desktop
divergence:

- `tests/desktop/client.spec.ts:23-31` `typeIntoBlock()` — used by nine green tests in the same suite — shows
  the live surface in its own comment and code: a block is a read-only surface until activated; clicking
  mounts the editor and `Ctrl+Enter` commits it back.
- `tests/e2e/working-editor.spec.ts` — green on this host, same Chromium family — pins `Enter` inside a block
  as an intra-block newline with an explicit count assertion ("// Enter keeps the block (one block, two
  lines)"), which is the accepted Phase 07 D6 deviation, and reaches structure through the selection bar
  (`Выбрать блок` → `Вложить` / `Поднять`) rather than `Tab`.
- The desktop shell behaved exactly as that specification says (block count stayed 1). So both shells agreed
  with each other and disagreed with the spec; the masked defect was the spec's UI model, not the product.

Decision: rewrite only the driver steps of `scenario()` onto the live surface — click-to-activate,
`pressSequentially`, `Ctrl+Enter` commit, selection-bar indent/outdent, the same page-create / move / search /
collapse / export path — while keeping the comparison machinery identical: the same `/local/editor` snapshot
read (served to the web shell by the `editorHost()` Vite plugin and to the desktop by the Electron main route),
the same UUID-free normalization to content plus parent/page names, the same revision-equality assertion that
collapse is renderer-local, the same deep snapshot equality and byte-for-byte exported-Markdown equality.
Forbidden: dropping any of the six compared intents, trading deep equality for a looser check, or introducing
a skip/fixme path. The operator approved this extension on 2026-10-07; because AGENTS.md treats a scope change
as planning repair, a fresh PRE review covers it before the rewrite proceeds.

### D7 — The stale keyboard contract is repaired in the main spec, not worked around in the driver

The PRE review of the D6 repair found a conflict that D6 itself had missed, and it is real: the frozen main
spec `openspec/specs/editor-ui/spec.md:9-13` still requires

> Scenario: Enter splits a focused block — WHEN the user presses Enter — THEN the editor SHALL issue one
> semantic split intention

and `openspec/specs/editor-ui/spec.md:76-80` repeats it as the `Keyboard editing` scenario, while everything
executable asserts the opposite: `packages/editor-ui/src/index.ts:48-62` (plain `Enter` is a line inside the
block; only `Ctrl+Enter` commits), `packages/editor-ui/src/rich-block-editor.tsx:32-33,60`, BDD
`tests/bdd/features/editor.feature` and the green `tests/e2e/working-editor.spec.ts:37-40`. Task 2.4 therefore
would have asserted behavior that an active main-spec requirement forbids — and because
`openspec/specs/editor-ui/**` was outside this change's process scope, the contradiction would have stayed
undeclared, which `docs/VERIFICATION-LEDGER.md:41` explicitly forbids ("A conflict … must be entered into an
OpenSpec update before implementation of the affected behavior continues").

How the drift happened (verified, not inferred): the operator-approved deviation exists only in
`openspec/changes/archive/2026-10-06-rich-block-editor/specs/editor-ui/spec.md:4,11-15` — and that delta kept
the contradictory `Scenario: Enter splits a focused block` next to the new
`Scenario: Plain Enter adds a line instead of splitting`, which is why nothing failed at sync time. The
requirement text was never synced (`git log -- openspec/specs/editor-ui/spec.md`: `1f67a39` synced, reverted
by `8b0205f`; later syncs `a6082cd`, `7f6aa8c` added other requirements), and `7f6aa8c` re-imported a
`Keyboard editing` scenario asserting the retired split behavior. The named-deviation registry
(`docs/VERIFICATION-LEDGER.md:35-39`) lists only `TESSERA-LOCAL-COLLAPSE`, so the accepted keyboard deviation
was never registered either.

Decision (operator-approved 2026-10-07, option "рассинхрон в этом change"): this change also carries an
`editor-ui` spec delta (`specs/editor-ui/spec.md`) that retires the stale keyboard contract and registers the
deviation as `TESSERA-RICH-BLOCK-KEYBOARD` in the ledger's named-deviation registry, and
`openspec/specs/editor-ui/**` is added to `PROCESS_CONTROL_SCOPE` for exactly that purpose.

The delta is shaped the way OpenSpec forces an honest deletion to look: a `MODIFIED` requirement may not drop a
scenario the main spec still carries (`openspec validate --strict` rejects it: "a MODIFIED requirement replaces
the whole block, so archive refuses to drop them"), so `Editor sends semantic structural intents` is retired by
name with its reason recorded, and its surviving obligation is restated verbatim in the added requirement
`Editor sends explicit structural intentions`, which carries the corrected scenarios. `Local editor persists
actual text and structure` stays a plain `MODIFIED` — both of its scenario names are kept and only their
content is corrected, so nothing silently disappears there either.

- Assertion strength is not traded away: the delta restates the still-true obligations verbatim — explicit
  insert/indent/outdent/move intentions through the command boundary, no direct graph-storage access from the
  editor, `Tab`/`Shift+Tab` → indent/outdent (pinned green by `tests/unit/editor-keymap.test.ts:53-60`),
  Backspace/Delete character editing, focus restoration, and the `Edit and reopen` recovery scenario. Only the
  false `Enter` → split claim is removed, and it is removed by name with a reason instead of being edited out.
- Why not a separate carrier change: the carrier would have to re-open the same archived evidence, and until it
  landed every later change would inherit an active requirement that all green suites violate. Repairing it
  here keeps one honest reason to re-run `openspec validate --all --strict` — which is the executable check of
  the spec corpus itself.
- Why not "keep the spec and assert splits": that would need product changes in `packages/editor-ui`, which are
  out of this change's scope and would contradict an operator-approved Phase 07 decision and its green suites.
- AGENTS.md stop condition ("upstream docs and executable behavior conflict", "a change would alter a public
  compatibility contract") is honored by naming the conflict, choosing from executable evidence plus an
  explicit operator decision, and covering the widened scope with a fresh PRE review.

Two consequences of the same drift class are handled explicitly rather than left implicit:

- `docs/DESKTOP.md:21` teaches users "Enter splits blocks; Tab/Shift+Tab changes nesting". That document is now
  in process scope and task 4.6 corrects the sentence, because leaving a shipped guide contradicting the newly
  registered deviation would recreate the same dishonesty one layer down.
- One sibling desync is declared, not repaired here: `archive/2026-10-06-rich-block-editor/specs/editor-ui/spec.md:23-30`
  also modified `Selection and hierarchy are view state` with a `Rich section collapse is persisted` scenario,
  which never reached the main spec either (`openspec/specs/editor-ui/spec.md:15-21` lacks it) even though the
  behavior is pinned green by `tests/unit/rich-sections.test.ts`. It is outside this change's stated purpose
  (the keyboard contract that the cross-shell acceptance depends on), so this change records it and leaves it
  for its own change instead of quietly expanding into rich-document semantics.

## Risks / Trade-offs

- [The engine fix exposes a genuine web↔desktop divergence previously masked by the environment blocker] →
  treat it as a real defect: stop, root-cause, and either fix inside the declared scope or record a stop
  condition in this change. Weakening or normalising the cross-shell assertions is forbidden. **Realized
  during apply — and it was not a divergence:** the scenario failed on a stale UI model, root-caused in D6
  against green `tests/e2e/working-editor.spec.ts` evidence, with both shells agreeing with each other and
  disagreeing with the spec. The repair retargets the driver (task 2.4); product code stays out of scope.
- [Edge version drift changes behaviour independently of Tessera] → the resolved channel is printed per run;
  a drift-driven failure is attributed to environment after reproducing with `TESSERA_BROWSER_CHANNEL=chromium`
  on a host that has the pinned engine, and is recorded rather than patched away.
- [`msedge` becomes an undocumented implicit dependency for future hosts] → `.env.example` documents
  `TESSERA_BROWSER_CHANNEL` with the default and the override; `docs/source-map.md` records the host
  constraint next to the existing corporate-proxy mitigations.
- [Doc refresh silently inflates a claim] → every table row cites an executable artifact (parity file name or
  BDD tag) and keeps `compatible: false` where the executed report says so; POST review re-checks each row.
- [Repairing the `editor-ui` keyboard contract in the main spec weakens a public contract] → the delta deletes
  only the claim no executable artifact supports and restates every remaining obligation verbatim, including
  `Tab`/`Shift+Tab` → indent/outdent pinned by `tests/unit/editor-keymap.test.ts:53-60`; the deviation becomes
  a named registry entry (`TESSERA-RICH-BLOCK-KEYBOARD`) instead of prose, and the POST review diffs the
  MODIFIED requirement against the green suites line by line.
- [Cross-shell run depends on prebuilt desktop artifacts] → tasks order `pnpm build:desktop` (and
  `pnpm package:desktop` where `client.spec.ts` requires the packaged executable) before the desktop runs, so
  the green result is reproducible from a clean tree.

## Migration Plan

No deployment or data migration. Apply sequence: red baseline captured → engine resolution + env doc →
green desktop runs → documentation refresh → gates → POST review → archive (which syncs the `editor-ui`
keyboard-contract repair into the main spec together with the two harness/oracle requirements). Rollback is
reverting the `tests/desktop/cross-shell.spec.ts` launch line plus the `.env.example` line, which restores the
previous behaviour and reopens the recorded environment gate; documentation rows revert with it, and reverting
the `editor-ui` delta restores the retired `Enter`-splits assertion in the main spec — a state this change
exists to remove, so a rollback must also reopen the keyboard-contract conflict explicitly rather than leave
it silent.
