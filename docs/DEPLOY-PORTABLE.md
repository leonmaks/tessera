# Portable deployment on a standard-user Windows laptop

Audience: one named laptop where the operator has an ordinary domain account, no local admin, no `su`
equivalent, and no usable package registry. Nothing here needs elevation, an installer, a service, a
write under `Program Files`, or network access on the target machine.

## Why elevation is not required

The distribution is an `@electron/packager` output folder: no installer, no updater, no registry
install step (`scripts/package-desktop.mjs`). The application writes exactly two trees, and both are
chosen by environment variables the shell reads before anything is opened:

- `TESSERA_USER_DATA` replaces Electron's user-data directory (`apps/desktop/src/main.ts`). Everything
  Chromium and the shell derive from it — cache, GPU cache, `Local Storage`, `Preferences`
  and `window.json` — moves with it, so relocating it makes the install self-contained.
- `TESSERA_GRAPH_PATH` selects the SQLite file instead of `<userData>/graphs/default/graph.sqlite`.
  Its parent directory is created by the graph host (`mkdirSync(dirname(input), { recursive: true })`
  in `packages/desktop-cli-runtime/src/editor-host.ts`), so an empty destination needs no preparation.

Standard users may write their own profile directories and `HKCU`; that is all the application asks
for. The default `%APPDATA%\Tessera` profile also runs without elevation — relocating state is about
portability, backup and leaving nothing behind, not about permissions.

## Build the release on the build machine

`pnpm package:desktop` produces `dist/releases/Tessera-win32-x64/` plus a ZIP of it (~159 MB). It runs
`pnpm build:desktop` first, which bundles the renderer into `dist/desktop/web` and copies it into the
package, so **the ZIP must be rebuilt after any change under `apps/` or `packages/`** — an older ZIP
silently ships an older editor. Verify freshness by content rather than by timestamp alone when it
matters.

The ZIP carries its own Node and Chromium runtimes and works offline. The target machine needs no
Node, no pnpm, no Visual Studio and no download. Copy it over removable media or an internal file
share. Only Windows x64 is qualified.

## Layout on the laptop

```
D:\Tessera\
├── Tessera.cmd              <- copy of deploy/Tessera.cmd
├── data\graph.sqlite        <- created on first start
└── Tessera-win32-x64\       <- extracted from the ZIP, whole folder
    └── Tessera.exe
```

Extract the entire folder before running anything: the EXE needs its neighbouring Electron resources.
Then copy `deploy/Tessera.cmd` next to it and start the app through that script — including from a
shortcut. Launching `Tessera.exe` directly works, but without the two variables the profile and the
graph land in `%APPDATA%\Tessera`, which is precisely what the portable layout is meant to avoid. The
script keeps both inside its own folder, and it leaves already-defined variables alone, so an explicit
`TESSERA_GRAPH_PATH` set earlier still wins. `deploy/Tessera.cmd` is deliberately not packed into the
release: its contract is to be a sibling of `Tessera-win32-x64`.

Check the address the application actually uses: **Файл → Расположение данных** shows the active graph
path. It must read `D:\Tessera\data\graph.sqlite`, not a path under `%APPDATA%`.

## First launch

The build is unsigned, so SmartScreen shows "Windows protected your PC" on the first run of every new
copy; "More info → Run more info" is not offered — the button is "Run anyway". Expect it again after
each replacement of the folder. If the device enforces an allowlist (AppLocker, WDAC or a corporate
equivalent) that only permits execution from `Program Files`, this route fails at execution and cannot
be worked around from user space — that is an administrative decision, see "Out of scope".

Store working data on a local disk. SQLite locking over a mapped network drive or a USB stick is not a
safe daily setup; removable media is for transporting the folder, not for editing on it.

## Updating, rolling back, moving

Close the window first. Closing flushes drafts through the same semantic commands as any other write,
and a save the graph rejected keeps the window open with an explanation instead of discarding
anything. Replace only `Tessera-win32-x64\`; keep `data\` and `profile\`. Rollback is putting the
previous folder back: no schema migration exists, so the previous build reopens the same file, and
window geometry and zoom survive in both directions.

One writer owns a graph: `data\graph.sqlite.lock` sits next to the file, and a second launch of the
same desktop profile focuses the running window (`docs/DESKTOP.md`). Stale-lock recovery never steals a
live process id, so a lock left by a killed process is explained rather than bypassed — find and close
the owner.

Do not copy a live `graph.sqlite` as a backup. Close the application first, or use the consistent
backup adapter in `packages/graph-db/src/backup.ts`; it has no UI or CLI entry point yet, so today the
honest instruction is "close it, then copy".

To move notes from another machine, copy the graph file with the application closed there, place it in
`data\`, and confirm with **Файл → Расположение данных**. Existing `%APPDATA%\Tessera` graphs and web
`.tessera/graph.sqlite` files are never copied, moved or deleted automatically.

Uninstall is deleting the folder. Nothing else of ours remains except per-user registry keys and, if
the default profile was ever used, `%APPDATA%\Tessera`.

## Out of scope

- Code signing, automatic updates and a machine-wide install all require elevation and are not offered.
- A served multi-user mode does not exist yet. The renderer only ever talks to `POST /local/editor`
  (`packages/graph-client/src/editor-client.ts`); today that host binds to `127.0.0.1` and owns exactly
  one graph behind a file lock. Browser-only SQLite in OPFS exists
  (`packages/graph-db/src/browser-opfs.ts`) but is exercised only by `tests/e2e/browser-worker.spec.ts`
  and is not wired into the shipped renderer, so a bare static host answers with an unusable app. Put
  several users behind one address requires a real server phase with OpenSpec carriers, not a deploy trick.
- Running the web renderer against a local Node host is possible in code (`scripts/editor-host.ts`
  installs `/local/editor` on the Vite preview server too), but it needs Node ≥ 22.20 plus installed
  workspace dependencies on the laptop, and deep links need a rewrite onto `index.html`. Qualify that
  path for a developer machine only; it has not been measured here.

## Verification

- `pnpm package:desktop` exited 0 on 2026-10-10 (08:27 local, commit `54eeee8`); the resulting
  `dist/releases/Tessera-win32-x64.zip` is 159 073 414 bytes.
- The packaged bundle carries the current editor: `blockNavigation` with `Mod-Home`/`Mod-End` and the
  logical-caret mapper are present in the minified renderer under both `dist/desktop/web` and
  `dist/releases/Tessera-win32-x64/resources/app/web` (the packager puts the contents of `dist/desktop`
  into `resources/app`, so the renderer lands in `resources/app/web`), which is how staleness of an old
  ZIP gets caught.
- `deploy/Tessera.cmd` was exercised in a throwaway directory. Without a sibling `Tessera-win32-x64`
  it prints `Tessera.exe is missing: extract the whole Tessera-win32-x64 folder next to this file.`
  and exits non-zero. With the freshly built package reachable through a directory junction it started
  the app and created `data\graph.sqlite` plus a complete Electron profile (`Cache`, `GPUCache`,
  `Local Storage`, `Preferences`) inside that throwaway directory. A normal close (a window message to
  the process id started from that directory, not an image-name kill) released `graph.sqlite.lock` and
  left `data\graph.sqlite` and `profile\window.json` behind.
- `pnpm test:desktop` against these freshly packaged resources: 24 passed, exit 0 (1.5 m). It includes
  `packaged: offline restart from path with spaces preserves UUIDs and revision`, which launches the
  packaged `Tessera.exe` from an installation path containing spaces, with `TESSERA_USER_DATA` relocated
  and outbound network requests blocked — so the two properties this deployment relies on (relocatable
  profile, offline run, spaces in path) are pinned, not assumed.
- The script avoids labels, `goto` and multi-line blocks because those constructs mis-parse when a batch
  file is checked out with LF endings; `.gitattributes` pins `*.cmd` to CRLF for the same reason.
