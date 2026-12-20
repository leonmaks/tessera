# Portable deployment on SberOS Linux (x86_64), no administrator rights

This is the Linux sibling of [DEPLOY-PORTABLE.md](DEPLOY-PORTABLE.md): the whole application lives in one folder you
own, together with its profile and its graph. Nothing is installed, nothing writes into `$HOME/.config`, and no
elevation is requested at any point — which is the point, because the target account has no administrator rights.

Tessera Portable v0.1.0 passed a launch and restart check on Ubuntu 24.04.4 LTS x86_64 under WSL 2.
**Launch on SberOS itself is still unverified.**

## Release archive

`Tessera-SberOS-x64-portable.tar.gz` includes `Tessera.sh`, `probe-sberos-linux.sh` and the Electron runtime.
The archive preserves executable permissions for these scripts and the runtime binaries. [Download the v0.1.0 archive](https://github.com/leonmaks/tessera/releases/download/v0.1.0/Tessera-SberOS-x64-portable.tar.gz).

## What the build host produces

On the machine where the repository is checked out (Windows in our case; Linux works the same):

```
pnpm build:desktop
node scripts/package-desktop.mjs --platform linux --arch x64
```

The October 2026 build-host checkpoint recorded this output:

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

For a local build, copy `Tessera-linux-x64.tar.gz` and `deploy/Tessera.sh` to the laptop.

## Check the target environment

Run the probe before starting Tessera. From the extracted release folder, run `sh probe-sberos-linux.sh`.
From a repository checkout, run:

```sh
sh deploy/probe-sberos-linux.sh
```

The probe changes nothing except writing its own report file (`tessera-host-probe-<timestamp>.txt`). It reports the
distribution, whether unprivileged user namespaces work (`unshare -Ur: OK` or `unshare -Ur: BLOCKED`), each shared
library Electron needs as `OK`/`MISS`, whether execution is permitted from the folder you intend to install into, and
whether that mount is `noexec`. Its output decides two things: which libraries (if any) administration must install,
and whether the sandbox situation below applies to you.

## Install

Extract the release archive into the folder that will hold everything, for example `$HOME/Tessera`:

```sh
mkdir -p "$HOME/Tessera"
tar -xzf /path/to/Tessera-SberOS-x64-portable.tar.gz -C "$HOME/Tessera"
```

For the local `dist/releases/Tessera-linux-x64.tar.gz` produced by `tar.exe` on the Windows build host, extract it
alongside the copied `Tessera.sh` and apply the following permissions. The build-host archive recorded in
`evidence/archive-modes.md` stored regular files as `-rw-rw-rw-` and directories as `drwxrwxrwx`.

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
2. Replace `Tessera-linux-x64/` with the newly extracted directory. Apply the `chmod` sequence above when using a local Windows build-host archive.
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

## Verified on Ubuntu under WSL 2 — 2026-12-20

The tested v0.1.0 release archive matched SHA-256
`c15773296125900977970fabfd7e69d0ab623bff1df6ba31ac8c879daacc52ac`. A smoke test ran as an ordinary user on Ubuntu
24.04.4 LTS x86_64 under WSL 2 with Xvfb and Electron's sandbox enabled.

- The bundled `Tessera.sh` opened the editor from a fresh extraction. The profile was created in `profile/` and the graph in `data/graph.sqlite` inside the deployment folder.
- The test created a page and a block through the editor, saved the text and closed the application normally. The graph lock was released on exit.
- A second launch through `Tessera.sh` restored the saved text, page and block UUIDs, and graph revision `4`.

## Pending on SberOS

Launch and data persistence on SberOS itself are still unverified. Task group 6 records the target-machine procedure. [SberOS portable qualification tasks](../openspec/changes/add-sberos-portable-desktop/tasks.md#6-executed-qualification-on-the-target).

- That the package starts at all on the target, offline, without administrator rights.
- Whether the packaged renderer sandbox works with the target machine's configuration.
- Wayland and X11 session behavior, IME/Russian keyboard input, HiDPI scaling, suspend/resume.
- Compatibility of the v0.1.0 Electron runtime with the target machine's glibc and installed libraries.
- Performance and memory behavior on the laptop hardware.
- Any desktop-integration niceties (a `.desktop` entry, file associations, autostart) — deliberately out of scope: the
  launcher is the interface.

### Portable v0.1.0 launch and restart check

**Status: not verified on SberOS.** Run this check in a graphical SberOS session from an ordinary user account.

1. Download the v0.1.0 archive from [Release archive](#release-archive). In the terminal, change to the download
   folder, then extract the archive into a fresh user-owned directory and start Tessera without `sudo`.

   ```sh
   test_dir=$(mktemp -d "$HOME/Tessera-v0.1.0-test.XXXXXX") &&
     tar -xzf Tessera-SberOS-x64-portable.tar.gz -C "$test_dir" &&
     cd "$test_dir" &&
     env -u TESSERA_USER_DATA -u TESSERA_GRAPH_PATH sh Tessera.sh
   ```

2. In **Файл → Расположение данных**, confirm that the graph path is `$test_dir/data/graph.sqlite`. Create the page
   `Проверка SberOS`, add a block containing `Запись сохранена после перезапуска` and press `Ctrl+Enter`.
3. Close Tessera through **Файл → Выход**. In the same terminal, run
   `env -u TESSERA_USER_DATA -u TESSERA_GRAPH_PATH sh Tessera.sh` again. Check the graph path, open `Проверка SberOS`
   and compare the block text with the original.

The check passes if both launches succeed as an ordinary user, the graph path stays the same and the block text
matches exactly. If a step fails, record the step and the exact error message.

#### SberOS run report template

Fill in after running the check on SberOS. Record the OS version from `cat /etc/os-release`.

```text
SberOS version: <version>
Launch without sudo: <window opened or exact error>
Save a test entry: <entry saved or exact error>
After normal exit and restart: <whether the same graph path and exact block text were restored, or exact error>
```
