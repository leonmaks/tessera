# Upgrade checkpoint: binary download blocked

## Completed

- Initial PRE and corrected-invocation PREv2 independently PASS; actual pnpm phase:pre PASS before tests and again before focused RED.
- Direct focused Vitest RED: exactly1 test failed because manifest44.7.0 did not equal45.3.2 (red-focused.log); no unexpected focused failure.
- Official npm metadata lookup via escalated network succeeded: electron45.3.2, integrity sha512-bPO0MMvJCdKdPfXgd3ES8zupu+ocr6XmSuRGwyZazTiigTz8jE7rwukSkck0iomS6UZeFuCwzu0uanMD/D34uw==.
- `pnpm add -D -w -E electron@45.3.2 --ignore-scripts` exit0. It installed exactly one package replacement. scripts/package-desktop.mjs pin updated to45.3.2.
- Compared generated lock against captured inherited lock: only Electron specifier, resolution, integrity and snapshot key changed; unrelated inherited resolutions preserved.
- Direct focused Vitest GREEN:1 file/1 test PASS exit0. This checks metadata/pins only, not an executable installation.

## Environment failure / hard stop

`node node_modules/electron/install.js` with escalated network failed exit1: TypeError fetch failed. No global dependency lifecycle permission was enabled. A read-only HEAD probe to the official asset https://github.com/electron/electron/releases/download/v45.3.2/electron-v45.3.2-win32-x64.zip exposed Node TLS ECONNRESET (errno-4077). The independent PowerShell Invoke-WebRequest HEAD probe also failed establishing SSL. The local Electron cache contains no45.3.2 artifact.

Classification: environment/network access to GitHub release assets. No TLS verification was disabled; no mirror, old runtime masquerading as45.3.2, checksum bypass or fabricated runtime evidence was used. node_modules/electron/path.txt is absent: the npm package is installed but the Electron binary is not. Development launch is unavailable until the installer succeeds.

Final inherited integrity audit also failed exit1 on one newly observed path outside this change: openspec/changes/archive/2026-11-14-fix-table-sort-paint-budget/evidence/cleanup-2026-11-14/plan.json. No captured inherited file hash change was reported. This agent did not create or modify that cleanup plan; its provenance is unverified and may be concurrent work. It was neither deleted nor added to the frozen baseline to manufacture PASS. A separate reviewed reconciliation is required before acceptance.

## Remaining / resume boundary

Restore HTTPS access to the official release asset, then run only the official installer and independently read process.versions.electron. Renew review if planning/control changes. Run the tagged BDD, build, unchanged full native suite, portable package/binary version, full parity and pnpm verify. No such acceptance is claimed. Required integrity audit is recorded separately. All earlier inherited failures and interrupted broad test evidence remain unresolved. POST, archive, release and next-phase progression are forbidden.

Rollback captures remain available under evidence/before-*; restoring dependency files and reinstalling the frozen old lock is possible without touching graph data, but no rollback was silently performed.
