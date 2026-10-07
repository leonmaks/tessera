# Proposal

## Why

The implementation roadmap is delivered (Phases 00–14 archived), but the repository cannot state what it
is actually entitled to claim as a release. Two things block an honest release-scope statement: the last
red executable gate — the `@electron-desktop` cross-shell acceptance, which fails on this host because
`tests/desktop/cross-shell.spec.ts` launches Playwright's bundled Chromium and that download is blocked by
the corporate proxy (`%LOCALAPPDATA%\ms-playwright` holds only `.links`) — and a compatibility matrix whose
qualification note is frozen at 2026-09-15 ("L0–L8 each currently have zero verified upstream parity
fixtures") while the verification ledger now carries three real `compatible: true` / `upstream-execution`
rows. The operator chose the release-scope path on 2026-10-07: close the executable gate, make the evidence
documentation agree with the ledger, and declare per-level claims without promoting any test double.

## What Changes

- Make the desktop cross-shell acceptance runnable on a host that has no Playwright-bundled Chromium:
  the browser provider is resolved explicitly (`TESSERA_BROWSER_CHANNEL`, defaulting to the system
  `msedge` channel already used by `playwright.config.ts` for `tests/e2e`) and SHALL fail loudly when no
  engine resolves. No `test.skip`/`fixme` path may turn a missing engine into a green run. This closes the
  `cross-shell.spec.ts` environment gate recorded since task 7.3.
- Re-express the cross-shell driver against the editor surface that actually exists (discovered during
  apply, once the engine fix let the scenario run for the first time since task 7.3): blocks are a read-only
  `[data-block]` surface activated by click and committed with `Ctrl+Enter`, and `Enter` inside a block keeps
  one block with two lines — the Phase 07 D6 deviation already pinned by `tests/e2e/working-editor.spec.ts`.
  The previous driver assumed an always-editable plain textarea where `Enter` splits the block and `Tab`
  indents, so it asserted a UI model this project no longer has. The parity intent is preserved unchanged:
  the same six intents (editing, history, cross-page movement, search, collapse, export) run identically in
  both shells, compared by the same normalized full-state snapshot equality and the same byte-for-byte
  exported-Markdown equality. Assertions are retargeted to the current surface, never reduced.
- Repair the stale keyboard contract in the frozen `editor-ui` main spec instead of working around it in the
  driver (found by the PRE review of that repair — see design D7): `openspec/specs/editor-ui/spec.md` still
  requires an unmodified `Enter` to split a block, which every green suite contradicts, while the
  operator-approved deviation lived only inside an archived change's delta and was never registered as a named
  deviation. This change carries an `editor-ui` MODIFIED delta stating the shipped contract (`Enter` = line
  inside the block, `Ctrl+Enter` = commit and exit) and restates unchanged every obligation that is still true
  (`Tab`/`Shift+Tab` indent-outdent, Backspace/Delete character editing, explicit structural intentions through
  the command boundary, reload/recovery), and registers `TESSERA-RICH-BLOCK-KEYBOARD` in the ledger's
  named-deviation registry.
- Refresh `docs/COMPATIBILITY-MATRIX.md`: replace the stale 2026-09-15 qualification note, add the missing
  Phase 10–14 status sections, and give every L0–L8 row the fixture count, evidence kind, candidate suite
  and named deviations the matrix itself already demands.
- Add an explicit release-scope qualification record: for each compatibility level, name the evidence kind
  (`upstream-execution` / `test-double` / source inspection), the parity fixtures present, and the open exit
  gate. Levels with no upstream execution stay declared **unqualified** — they are never omitted and never
  promoted.
- Preserve, unrelabelled, the two gates this change does not close: Phase 03
  `UPSTREAM_PARSER_ORACLE_MISSING` (its work lives in the still-blocked `restore-parser-oracle` planning
  handoff) and the fact that Phases 08, 10–14 roadmap exits are recorded non-executable because no
  pinned-upstream analogue exists.

No product runtime, graph, worker, editor or protocol code changes. `skip_specs` is not used: the harness
browser-provider contract and the release-scope evidence record are real normative behaviour.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `repository-harness`: adds the requirement that the cross-shell editing acceptance selects its browser
  provider explicitly on hosts without a bundled engine and fails loudly instead of silently skipping, so a
  missing engine can never be reported as a pass.
- `compatibility-oracle`: adds the requirement that release qualification is recorded per compatibility
  level with its evidence kind and open exit gate, and that the matrix and the verification ledger agree;
  absence of upstream execution must be declared, not dropped.
- `editor-ui`: retires the stale keyboard contract — the requirement `Editor sends semantic structural
  intents`, whose only scenario asserts that an unmodified `Enter` splits a block — and restates its surviving
  obligation verbatim as `Editor sends explicit structural intentions` (split and merge remain explicit
  structural intentions, an unmodified `Enter` adds a line inside the block, `Ctrl+Enter` commits and exits),
  while `Local editor persists actual text and structure` keeps both scenario names and only corrects their
  content. Every obligation that is still true is restated unchanged.

## Impact

- Tests/harness: `tests/desktop/cross-shell.spec.ts` — the engine launch site plus the driver steps that
  target the retired plain-textarea surface (see design D6); the comparison machinery, snapshot normalization,
  deep-equality assertion and export-equality assertion stay as they are. `.env.example` documents
  `TESSERA_BROWSER_CHANNEL` informationally — Playwright reads it from the process environment, there is no
  dotenv loader in this repository. `playwright.electron.config.ts` is deliberately not in scope: design D2
  rejects config-level resolution because `use.channel` cannot affect a direct `chromium.launch()` call.
- Evidence docs: `docs/COMPATIBILITY-MATRIX.md`, `docs/VERIFICATION-LEDGER.md`, `docs/source-map.md`,
  `docs/phase-control/CURRENT_PHASE.md`. Shipped user docs: `docs/DESKTOP.md` gets one corrected sentence
  (task 4.6) because it currently teaches the retired `Enter`-splits behavior. Specs: this change's delta is
  archived into `openspec/specs/editor-ui/spec.md`, whose archive destination is pre-listed in
  `PROCESS_CONTROL_SCOPE` following the Phase 10–13 precedent, so archiving registers no scope drift.
- Compatibility levels: evidence documentation for L0–L8; L5 gains a runnable cross-shell acceptance on this
  host while remaining candidate-only (no upstream editor adapter exists, so `tests/parity/editor-ui.test.ts`
  keeps `compatible: false`).
- Upstream evidence: this change creates no new `upstream-execution` row. The three real rows
  (`properties-classes`, `tasks-journals`, `query-engine`) stay the only upstream-executed fixtures; the
  parser differential route stays blocked in `restore-parser-oracle`.
- Migration/rollback: no persistence or protocol change, no migration, no rollback plan needed. Reverting the
  harness change restores the previous `chromium.launch()` behaviour and reopens the environment gate.
- CI: unaffected — `.github/workflows/ci.yml` runs on ubuntu-latest and does not execute
  `test:bdd`/`test:e2e`/`test:desktop`.
