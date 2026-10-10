# Portable deployment on SberOS Linux (x86_64), no administrator rights

This is the Linux sibling of [DEPLOY-PORTABLE.md](DEPLOY-PORTABLE.md): the whole application lives in one folder you
own, together with its profile and its graph. Nothing is installed, nothing writes into `$HOME/.config`, and no
elevation is requested at any point — which is the point, because the target account has no administrator rights.

Read the two sections at the end before trusting anything below: **what was executed** and **what was not**. The
package here is produced on a Windows build host and has not been run on SberOS yet, so this document is a procedure
plus an explicit statement of what still has to be proven on the laptop.

## What the build host produces

On the machine where the repository is checked out (Windows in our case; Linux works the same):

```
pnpm build:desktop
node scripts/package-desktop.mjs --platform linux --arch x64
```

That yields:

| Artifact | Size | SHA-256 |
| --- | --- | --- |
| `dist/releases/Tessera-linux-x64.tar.gz` | 123 793 946 bytes | `8fb573ccafb8b3516f73e532b53d80cf67f55a897e2ea945140e4cf3bf397727` |

Without the flags the same script produces the Windows route exactly as before
(`dist/releases/Tessera-win32-x64.zip`, 159 073 414 bytes, `e0b2d12d…`, and a per-file manifest identical to the
baseline taken before the script learned about targets — see
`openspec/changes/add-sberos-portable-desktop/evidence/windows-baseline-manifest.md`).

Run `pnpm build:desktop` once and then package both targets if you need both: one renderer build feeds both packages,
and that is verified by digest, not assumed — `evidence/package-hashes.md` records the same three digests for the build
output and for the resources embedded in each package.

Copy two things to the laptop: `Tessera-linux-x64.tar.gz` and `deploy/Tessera.sh`.

## Before installing: run the probe

```sh
sh deploy/probe-sberos-linux.sh
```

The probe changes nothing except writing its own report file (`tessera-host-probe-<timestamp>.txt`). It reports the
distribution, whether unprivileged user namespaces work (`unshare -Ur: OK` or `unshare -Ur: BLOCKED`), each shared
library Electron needs as `OK`/`MISS`, whether execution is permitted from the folder you intend to install into, and
whether that mount is `noexec`. Its output decides two things: which libraries (if any) administration must install,
and whether the sandbox situation below applies to you.

## Install

Extract into the folder that will hold everything, for example `$HOME/Tessera`:

```sh
mkdir -p "$HOME/Tessera" && cd "$HOME/Tessera"
tar -xzf Tessera-linux-x64.tar.gz
```

Then fix permissions. This step is **always required**, not a fallback: the archive was written by `tar.exe` on a
Windows host, and by measurement every regular member is stored `-rw-rw-rw-` — directories world-writable, no
executable bit anywhere, including on `Tessera`, `chrome_crashpad_handler`, `chrome-sandbox` and `*.so*` files
(`evidence/archive-modes.md` has the verbatim listing).

```sh
chmod -R go-w Tessera-linux-x64          # drop the world-writable modes the archive carried
chmod +x Tessera-linux-x64/Tessera \
         Tessera-linux-x64/chrome_crashpad_handler \
         Tessera-linux-x64/chrome-sandbox
chmod +x Tessera-linux-x64/*.so*
chmod +x Tessera.sh
```

`chmod -R go-w` matters on a shared laptop: it takes away write access from other accounts for the whole runtime tree.
Only the named binaries get the executable bit instead of a blanket `chmod -R +x`, so data files stay non-executable.
`chrome-sandbox` becomes executable, not setuid — making it setuid would require root, which this deployment does not
have and does not ask for.

Expected layout afterwards:

```
Tessera/
├── Tessera.sh              # the launcher you start
├── data/graph.sqlite       # created on first start
├── profile/                # created on first start (Electron profile)
└── Tessera-linux-x64/      # the runtime extracted from the archive
```

## Start

```sh
cd "$HOME/Tessera" && sh Tessera.sh
```

Start it through the launcher, not by double-clicking `Tessera-linux-x64/Tessera`: only the launcher points the profile
and the graph into this folder. If the extracted runtime is missing or not executable, the launcher says which path it
tried and exits non-zero instead of launching something half-installed. Arguments you pass are forwarded to the
application.

Confirm where the running client actually is: **Файл → Расположение данных** must show
`/home/<you>/Tessera/data/graph.sqlite`. If it shows something under `$HOME/.config`, the client was started without
the launcher.

## Update and rollback

1. Close the application normally and let it finish saving; closing releases `data/graph.sqlite.lock`. Never delete a
   lock file to get around a live instance — another process may be writing.
2. Replace `Tessera-linux-x64/` with the newly extracted directory and re-run the `chmod` sequence above.
3. Start again with `sh Tessera.sh`.

Rollback is the same operation with the previous version's directory. Neither update nor rollback touches `data/` or
`profile/`, exactly as on Windows. Because both shells open the same `node:sqlite` file, a folder deployed this way can
be opened later by `deploy/Tessera.cmd` on Windows and the notes come back unchanged — that round trip is regression
checked semantically (`tests/desktop/cross-shell.spec.ts`).

## If it does not start

- **`Tessera is missing or not executable`** — the launcher ran from a folder without the extracted runtime next to it,
  or the `chmod +x` step was skipped.
- **`error while loading shared libraries: lib…`** — the probe's `MISS` list names the libraries; they must be
  installed by administration. Nothing in the portable folder substitutes for them.
- **A Chromium sandbox error, and no window.** This is the case where the OS provides neither a usable unprivileged
  user namespace nor a root-owned setuid helper. **Nothing we ship turns process isolation off**: no `--no-sandbox`, no
  opt-out variable. The client stops with Chromium's own diagnostic rather than run unprotected, because renderer
  isolation is what keeps a document from reaching the rest of the process. What to ask administration for, either of:
  1. allow unprivileged user namespaces (on Debian-family systems often
     `sysctl kernel.unprivileged_userns_clone=1`, and on newer Ubuntu-based builds clearing
     `kernel.apparmor_restrict_unprivileged_userns` or adding a profile that permits it), or
  2. install the Electron `chrome-sandbox` helper as root-owned setuid for this application.

  Until one of them exists on the machine, the honest status is "cannot run safely here", not "run it without the
  sandbox".
- **Window appears but the save status stays `Не сохранено` after an edit** — the chosen folder is not writable. The
  error shown names the path the client tried to use, and no graph is opened anywhere else: it never silently falls
  back to the default profile location.

## Executed on Linux

Nothing yet. Every measurement quoted above comes from the Windows build host (archive listing, digests, manifests),
and the launcher's behavior is pinned by automated contracts that execute `deploy/Tessera.sh` through Git-for-Windows'
POSIX shell — that is not Linux. When the laptop run happens, task group 6 of
`openspec/changes/add-sberos-portable-desktop/tasks.md` books its evidence and this section lists the commands that
were actually executed there, with the state observed after each.

## Not executed on Linux (documented, not proven)

- That the package starts at all on the target, offline, without administrator rights.
- Whether the packaged renderer sandbox works there, i.e. which of the three sandbox cases the probe will report. Only
  the fail-closed behavior (never `--no-sandbox`) is pinned by tests.
- Wayland and X11 session behavior, IME/Russian keyboard input, HiDPI scaling, suspend/resume.
- glibc/version compatibility beyond the Electron 44.4.0 runtime we ship, and the actual set of distribution libraries
  present on the target.
- Performance and memory behavior on the laptop hardware.
- Any desktop-integration niceties (a `.desktop` entry, file associations, autostart) — deliberately out of scope: the
  launcher is the interface.
