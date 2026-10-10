# Archive permissions measured on this Windows host (task 4.3, design D2)

Command (Windows `tar.exe`, same tool the packaging step uses):

```
tar.exe -tvf dist/releases/Tessera-linux-x64.tar.gz
```

Totals: **87 members = 6 directory entries + 81 regular files.** The two counts are deliberately reported separately:
`tar -t` lists directory members, so a member count can never equal a file count, and this carrier compares regular
files against regular files only (`evidence/package-hashes.md`).

Every mode string in the archive is one of exactly two values: `drwxrwxrwx` (directories) and `-rw-rw-rw-` (files). No
member carries an executable bit:

```
-rw-rw-rw-  0 0 0   228355400 ... Tessera-linux-x64/Tessera
-rw-rw-rw-  0 0 0        15232 ... Tessera-linux-x64/chrome-sandbox
-rw-rw-rw-  0 0 0       1918544 ... Tessera-linux-x64/chrome_crashpad_handler
-rw-rw-rw-  0 0 0       2801720 ... Tessera-linux-x64/libffmpeg.so
-rw-rw-rw-  0 0 0           348 ... Tessera-linux-x64/resources/app/web/index.html
```

`.so` members in this bundle: `libffmpeg.so`, `libvk_swiftshader.so`, `libvulkan.so.1` — all three non-executable as
stored. This is why the deployment document carries an explicit `chmod` sequence instead of promising an executable
archive: `tar.exe` on this host also rejects `--mode` for gzip output ("Archive format gzip does't have such option"),
so there is no way to stamp modes from here. The `.zip` route that shipped before has the same property, and by
measurement it is not universal: within the Windows ZIP, `.exe` members are stored `-rwxrwxrwx`, so Windows consumers
get the bit while a Linux target gets none.

The Linux bundle contains `chrome-sandbox` as an ordinary file. Installing Chromium's setuid sandbox helper would need
root, which the target account does not have, so the deployment route relies on unprivileged user namespaces and never
on disabling the sandbox. The probe report decides which of those worlds the laptop lives in.

## Permission sequence to run after extraction (documented, executed only on the target)

```sh
chmod -R go-w Tessera-linux-x64     # the archive stores world-writable modes
chmod +x Tessera-linux-x64/Tessera
chmod +x Tessera-linux-x64/chrome_crashpad_handler
chmod +x Tessera-linux-x64/chrome-sandbox
chmod +x Tessera-linux-x64/libffmpeg.so Tessera-linux-x64/libvk_swiftshader.so Tessera-linux-x64/libvulkan.so.1
chmod +x Tessera.sh
```

`chmod +x` on `chrome-sandbox` grants the executable bit only. It cannot make the helper setuid without root, and no
step here tries to; if the OS provides no unprivileged user namespaces, the client refuses to launch and
`docs/DEPLOY-SBEROS.md` says what to ask administration for.

Whether these commands actually produce a runnable installation is **not** established by this file. It records the
archive state on the build host; task 6.x books the executed launch on the laptop separately.

## Environment blocker note

No blocker was hit: `electron-v44.4.0-linux-x64.zip` resolved from the local Electron cache and matched the checksum in
`node_modules/electron/checksums.json`, which is the path `scripts/package-desktop.mjs` takes before any download.
