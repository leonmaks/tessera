# Package digests — one renderer build feeding both targets (task 4.4)

Sequence executed on this host on 2026-10-10, `pnpm build:desktop` once and then the packaging step twice, so the
Windows and Linux bundles demonstrably carry the same renderer rather than two builds:

```
pnpm build:desktop
node scripts/package-desktop.mjs
node scripts/package-desktop.mjs linux-x64
```

`pnpm package:desktop` deliberately was not used for the second target: it chains `pnpm build:desktop && node
scripts/package-desktop.mjs`, which would rebuild between the two targets and defeat the point of the comparison.

## Archives

| Archive | Bytes | SHA-256 |
| --- | --- | --- |
| `dist/releases/Tessera-win32-x64.zip` | 159 073 414 | `e0b2d12d75505f929484b9cf912ad56b3cabffca6a06e4bdd55b4e1234265d0c` |
| `dist/releases/Tessera-linux-x64.tar.gz` | 123 793 946 | `8fb573ccafb8b3516f73e532b53d80cf67f55a897e2ea945140e4cf3bf397727` |

Sizes are not comparable across targets: different Electron runtimes. The Windows archive is also the byte size that
the already-shipped route documents (`docs/DEPLOY-PORTABLE.md` records 159 073 414 bytes for the same content), which
is a second sign the Windows path is untouched.

## Renderer resources embedded in each package

The renderer resources are read through the real embedded location, `<package>/resources/app/web`, because that is
where `@electron/packager` puts `dist/desktop`. Manifest = per-file `path → SHA-256`, walked over regular files only.

| Set | Regular files | Manifest digest |
| --- | --- | --- |
| build input `dist/desktop/web` | 3 | `c62fc023d5e121b94c2c83e32dcdbe6d4d986976ce4f0c81972981eb90605c78` |
| `Tessera-win32-x64/resources/app/web` | 3 | `c62fc023d5e121b94c2c83e32dcdbe6d4d986976ce4f0c81972981eb90605c78` |
| `Tessera-linux-x64/resources/app/web` | 3 | `c62fc023d5e121b94c2c83e32dcdbe6d4d986976ce4f0c81972981eb90605c78` |

All three digests are equal and the relative path sets are equal (`samePathSetAsBuild=true` in the measurement), so
one `pnpm build:desktop` did feed both packages — the parity requirement is checked rather than asserted. The three
files are `index.html`, `assets/index-YUf6Jxmr.css`, `assets/index-DNxTCBdB.js`.

Whole-bundle manifests (all regular files): Windows 82 files, `894f064fbb8454ea74ac9b572edb1aa8402654b471ca6c8121cd463ad1733c1f`;
Linux 81 files, `1efa5eec69ca8cd780a6633e9d8d46075be1e0a9c3ccec9191889c48de17f398`. Those differ by design — the two
Electron runtimes ship different files — and are not compared against each other.
