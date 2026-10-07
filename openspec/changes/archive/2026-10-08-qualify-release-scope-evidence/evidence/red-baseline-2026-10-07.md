# Red baseline — captured before any edit (2026-10-07)

Host: Windows, `C:\Work\gigacode\tessera`. HEAD at capture: `be9ea1e` (handoff commit), `BASE_COMMIT`
`c56fa661fcba44b92d22c64f9f51bae651ce9a40`. No source file had been modified for this change yet; only the
planning artifacts and the phase-control record existed. Every excerpt below is the actual command output.

## Task 1.1 — `pnpm build:desktop`, `pnpm test:desktop` (unmodified tree)

`pnpm build:desktop` → exit 0 (vite built `dist/desktop/web/*`, "✓ built in 519ms"; only the pre-existing
chunk-size warning).

`pnpm test:desktop` → **exit 1**, `9 passed / 1 failed (40.0s)`:

```text
  ok  1 tests\desktop\client.spec.ts:33:1 › SQLite runtime: independent editor saves and restarts (4.0s)
  ok  2 tests\desktop\client.spec.ts:50:1 › renderer isolation: no Node, external navigation, popups or native content execution (1.8s)
  ok  3 tests\desktop\client.spec.ts:70:1 › close: failed save keeps draft, cancel stays open, explicit save survives restart (3.8s)
  ok  4 tests\desktop\client.spec.ts:96:1 › close: explicit discard loses only unacknowledged draft; title drafts save before exit (5.8s)
  ok  5 tests\desktop\client.spec.ts:118:1 › export: native Markdown destination and cancellation (2.4s)
  ok  6 tests\desktop\client.spec.ts:134:1 › startup failure: unavailable graph displays an error, never saved (1.8s)
  ok  7 tests\desktop\client.spec.ts:142:1 › ownership: second process activates original instance without another writer (2.7s)
  ok  8 tests\desktop\client.spec.ts:158:1 › ownership: explicit existing graph reuses host and does not replace or terminate it (2.4s)
  ok  9 tests\desktop\client.spec.ts:170:1 › packaged: offline restart from path with spaces preserves UUIDs and revision (10.9s)
  x  10 tests\desktop\cross-shell.spec.ts:43:1 › cross-shell: identical editing, history, movement, search, collapse and export (708ms)

    Error: browserType.launch: Executable doesn't exist at C:\Users\Maksimshin-LN\AppData\Local\ms-playwright\chromium_headless_shell-1208\chrome-headless-shell-win64\chrome-headless-shell.exe
    ╔═════════════════════════════════════════════════════════════════════════╗
    ║ Looks like Playwright Test or Playwright was just installed or updated. ║
    ║ Please run the following command to download new browsers:              ║
    ║                                                                         ║
    ║     pnpm exec playwright install                                        ║
    ║                                                                         ║
    ║ <3 Playwright Team                                                      ║
    ╚═════════════════════════════════════════════════════════════════════════╝

      49 |   const browser = await chromium.launch();
         |                                  ^
        at C:\Work\gigacode\tessera\tests\desktop\cross-shell.spec.ts:49:34

  1 failed
    tests\desktop\cross-shell.spec.ts:43:1 › cross-shell: identical editing, history, movement, search, collapse and export
  9 passed (40.0s)
 ELIFECYCLE  Command failed with exit code 1.
```

Root cause confirmed exactly as designed: the single failure is the web-half launch site
`chromium.launch()` (`cross-shell.spec.ts:49`) demanding a Playwright-downloaded engine. The Electron half is
never reached. All nine `client.spec.ts` tests pass without a web engine, including the packaged-executable
case.

## Task 1.2 — `pnpm test:bdd` (unmodified tree)

→ **exit 1**: `106 scenarios (105 passed, 1 failed)`, `385 steps (383 passed, 1 skipped, 1 failed)`,
`1m 59.819s`. The single failing scenario is
`Native desktop acceptance` (`tests/bdd/features/electron-desktop.feature:46`), failing in
`electron-desktop.steps.ts:23` because it shells out to the cross-shell spec and asserts its exit code:

```text
Failed scenarios:
  1) Native desktop acceptance # tests\bdd\features\electron-desktop.feature:46
       When the native desktop scenario "cross-shell:" runs # tests\bdd\steps\electron-desktop.steps.ts:19
           AssertionError [ERR_ASSERTION]:
           ...
             x  1 tests\desktop\cross-shell.spec.ts:43:1 › cross-shell: identical editing, history, movement, search, collapse and export (768ms)
               Error: browserType.launch: Executable doesn't exist at ...\chromium_headless_shell-1208\chrome-headless-shell-win64\chrome-headless-shell.exe
           1 !== 0
```

**Count correction (tasks.md count-provenance rule).** `docs/VERIFICATION-LEDGER.md` records the Phase 09
release-gate run as "`pnpm test:bdd` | 89 passed, 1 failed". The re-measured corpus on this host is
**106 scenarios / 385 steps** (the suite grew after that run). The re-captured number wins; the ledger's
historical row stays as the record of that run and the corrected current size is stated in the new ledger
section for this change rather than rewriting history.

## Task 1.3 — browser-cache claim checked, not assumed

```text
C:\Work\gigacode\tessera> dir /b "%LOCALAPPDATA%\ms-playwright"
.links

C:\Work\gigacode\tessera> dir /b "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
msedge.exe
```

The `docs/source-map.md` claim holds: no downloaded Playwright engine exists in the cache (only `.links`), so
no bundled-engine launch can succeed on this host. A system Chromium-family engine (Microsoft Edge) **is**
installed, which is what `tests/e2e` already uses via `channel: "msedge"` and what design D1 resolves to by
default.
