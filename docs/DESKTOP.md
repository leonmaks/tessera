# Tessera desktop (Windows x64)

## Run

From the repository: `pnpm install`, then `pnpm dev:desktop`.
This builds local resources and opens Electron; no Vite server is required.

For distribution: `pnpm package:desktop` produces:

- `dist/releases/Tessera-win32-x64/Tessera.exe`
- `dist/releases/Tessera-win32-x64.zip`

Extract the entire ZIP before running `Tessera.exe`; the EXE needs its neighboring Electron resources. The distribution contains its own Node/Chromium runtime and works offline. It is unsigned, has no installer or automatic updater, and Windows may display an unsigned-app warning. Only Windows x64 is qualified here. Packaging uses Windows `tar.exe`; it reuses the Electron cache only after checking the archive against the installed package's SHA-256 checksum. The ZIP is not self-locating: launch it through `deploy/Tessera.cmd` to keep the profile and the graph inside one folder, which is also the deployment route for a machine where the user has no admin rights — see [docs/DEPLOY-PORTABLE.md](DEPLOY-PORTABLE.md).

`node scripts/package-desktop.mjs --platform linux --arch x64` packs the same `dist/desktop` output into
`dist/releases/Tessera-linux-x64.tar.gz`, started with `deploy/Tessera.sh`. The positional shorthand
`node scripts/package-desktop.mjs linux-x64` selects the same target; the flag form is the one documented everywhere else.
That target is documented in [docs/DEPLOY-SBEROS.md](DEPLOY-SBEROS.md), including which of its steps have actually been
executed on a Linux host; nothing here claims a second qualified platform.

## Data and editing

Desktop defaults to Electron's user-data directory, normally `%APPDATA%/Tessera/graphs/default/graph.sqlite`. Use **Файл → Расположение данных** for the actual path. `TESSERA_GRAPH_PATH` explicitly selects another graph; `TESSERA_USER_DATA` selects a separate application profile (useful for testing). Relative graph overrides resolve against the launch directory, so prefer absolute paths. Default data is independent of launch directory.

Existing `.tessera/graph.sqlite` web notes are not automatically copied, moved or deleted. A live compatible host for an explicitly selected graph is reused; legacy live PID locks fail safely. Do not delete a lock to bypass a running owner. A second launch of the same desktop profile focuses the original window.

Create pages in the left sidebar and add blocks with **+ Добавить блок**. Inside a block, `Enter` adds a line and `Ctrl+Enter` finishes editing: an unmodified `Enter` deliberately does not split a block here, which differs from DB-Logseq and is recorded as the accepted deviation `TESSERA-RICH-BLOCK-KEYBOARD` in `docs/VERIFICATION-LEDGER.md`. Nesting changes only through explicit structural commands — select blocks with the bullet at the left margin and use **Вложить** / **Поднять** in the selection bar, or drag a block onto another one (Alt drops it inside). Undo/redo groups semantic operations. Collapse is local interface state, persisted under the stable desktop origin, and does not commit a graph transaction. Markdown export opens a native save destination dialog. Closing with drafts offers Save, Cancel or explicit Discard. A failed save leaves drafts available in the live window. This is not crash-proof draft storage: only acknowledged graph commits are guaranteed after a crash.

Application rollback/replacement leaves the user-data directory and any explicit graph path intact. No schema migration is introduced. Build/package commands replace only disposable output under `dist`, never graph data. Do not copy a live SQLite file as a backup; use a SQLite-consistent backup capability.

## First-party addresses

The window is served by a registered `tessera://app` scheme whose handler resolves a request in
exactly one of two ways: a real file inside the bundled `web` directory (path traversal and symlink
escapes are refused before reading), or one path of a closed route table — `/`, `/index.html`,
`/journal`, `/journal/<YYYY-MM-DD>`, `/pages/<uuid>`. Nothing else is a document: an unknown path is
an error response, not a fallback `index.html`, and any address carrying a query string is refused
outright, including `/index.html?…`. The same table decides which frame is a trusted renderer, so the
close handshake and the native Markdown export stay available at a route address exactly as they are
at `/index.html`.

In-app navigation rewrites the address with `history.pushState`; it triggers neither a network load
nor `will-navigate`, so deep links, reloads and browser-style back/forward all resolve through that
same table. A cold start lands on `/index.html`, which is the journal feed — a listing screen, not an
arbitrary page. The page the user left is view state recovered from the stored session: because a
desktop exit never reaches the renderer's `pagehide` writer, the acknowledged close path persists that
session synchronously before the window goes away.

Addressing here is a Tessera product decision, not a claim about Logseq's own URL scheme; see the
carrier note `add-journal-and-pages-navigation` in `docs/VERIFICATION-LEDGER.md`. Deploying the same
renderer as a web product needs a server-side rewrite of unknown paths onto `index.html`: only the
shell knows the closed table, so a bare static host would answer a deep link with its own 404.

## Verification

`pnpm build:desktop` builds main, sandboxed preload, graph worker and shared web resources.
`pnpm package:desktop` creates the Windows folder and ZIP.
`pnpm test:desktop` runs Playwright Electron tests against built and packaged resources; build/package first.
`pnpm test:bdd` includes native acceptance scenarios and builds/packages their inputs once.
`pnpm test:e2e`, `pnpm test:parity`, and `pnpm verify` retain the web, compatibility-fixture and static/unit gates.

Tests use temporary profiles and graphs, not the default user graph. Native save/close dialog choices are supplied by the test driver; actual renderer, Electron, transport, worker and SQLite remain live. Synthetic failing workers are transport-failure fixtures, not parity oracles. Cross-shell tests compare independent web/Electron graphs but do not establish upstream Logseq equivalence. Full CLI/daemon route qualification, consistent-backup qualification and true pinned-upstream differential parity remain separate gates; this client is not a claim that all roadmap phases are complete.
