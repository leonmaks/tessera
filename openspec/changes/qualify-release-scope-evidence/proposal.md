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

## Impact

- Tests/harness: `tests/desktop/cross-shell.spec.ts` (browser launch site only, scenario body untouched) and
  `.env.example`, which documents `TESSERA_BROWSER_CHANNEL` informationally — Playwright reads it from the
  process environment, there is no dotenv loader in this repository. `playwright.electron.config.ts` is
  deliberately not in scope: design D2 rejects config-level resolution because `use.channel` cannot affect a
  direct `chromium.launch()` call.
- Evidence docs: `docs/COMPATIBILITY-MATRIX.md`, `docs/VERIFICATION-LEDGER.md`, `docs/source-map.md`,
  `docs/phase-control/CURRENT_PHASE.md`.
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
