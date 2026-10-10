# Windows packaging baseline before parameterization (task 4.2)

Captured to prove the Windows route still produces the same artifact after `scripts/package-desktop.mjs` learned about
targets. Comparison is over a per-file `path → SHA-256` manifest walked over regular files, never over container bytes.

## Before the change

`pnpm build:desktop` then `node scripts/package-desktop.mjs` with the pre-change script (no target argument, defaults
`win32`/`x64`), 2026-10-10:

```
bundle=Tessera-win32-x64
regularFiles=82
manifestDigest=894f064fbb8454ea74ac9b572edb1aa8402654b471ca6c8121cd463ad1733c1f
renderer under resources/app/web:
  819f746308a5f2159b41fd3b89923360be126e441f4e1df4971d158babe2a4df  resources/app/web/assets/index-DNxTCBdB.js
  9728c4c30b9ea89c838f42678308c971408d3fce360d564922689ab8902ae05f  resources/app/web/assets/index-YUf6Jxmr.css
  eb27ae6748d9c795119ac6c0f725887f6c84d76437a7bc27148b51e66c3805fb  resources/app/web/index.html
archiveBytes=135331840
```

## After the change

Same build output, packaged by the parameterized script without a target argument (and again with the explicit
`win32-x64`, which resolves to the same defaults):

```
bundle=Tessera-win32-x64
regularFiles=82
manifestDigest=894f064fbb8454ea74ac9b572edb1aa8402654b471ca6c8121cd463ad1733c1f
archiveBytes=159073414   (zip) / 123793946 (the linux tar.gz, different runtime, not comparable)
```

**Result: byte-identical manifest** — same 82 regular files, same digest, same three renderer resources as the build
output. Windows behavior is unchanged by this carrier.

## Container bytes are not stable, which is why the criterion is a manifest

The same bundle directory produced a 135 331 840-byte ZIP before the change and a 159 073 414-byte ZIP after it, while
the walked file manifest stayed identical (`894f064f…`). Windows `tar.exe` stores member metadata that varies between
runs, so any criterion phrased as "the archive is byte-for-byte the same" would be unfalsifiable in one direction and
flaky in the other. Tasks 4.2/4.4 compare manifests and report archive sizes separately; the 159 073 414 figure also
matches what `docs/DEPLOY-PORTABLE.md` already records for the shipped ZIP.
