## Why

The shipped desktop client runs on one laptop-class OS only. `docs/DESKTOP.md` qualifies "Windows x64" and
`openspec/specs/desktop-cli-runtime/spec.md:80` narrows the offline-launch requirement to "The Windows desktop
distribution", while `scripts/package-desktop.mjs:9,23,24` hardcodes `platform: 'win32', arch: 'x64'` and packs
with `tar.exe`. The operator must run Tessera on a SberOS Linux x86_64 laptop where the account has no admin
rights, so neither an installer nor a root-owned setuid helper can be installed there. Without this change the
product simply does not exist for that machine.

## What Changes

- Parameterize the desktop packaging step by target platform/arch so a Linux x86_64 bundle is produced from the
  same `dist/desktop` output, with an archive name per target; the Windows route stays byte-compatible with today.
- Add `deploy/Tessera.sh`, the Linux sibling of the already-shipped `deploy/Tessera.cmd`: it launches the packaged
  application with `TESSERA_USER_DATA` and `TESSERA_GRAPH_PATH` pointing inside the deployment folder, so profile
  and graph travel with the folder instead of landing in `$HOME/.config`.
- Add `docs/DEPLOY-SBEROS.md`: build/copy/run steps including the permission sequence design D2 proves necessary on a
  Windows build host, how to verify the active data location, update and rollback order, and the qualification state
  actually measured on Linux (which suites ran, which did not).
- Make the Chromium sandbox question explicit and fail-closed: where the operating system provides neither a
  root-owned setuid sandbox helper nor unprivileged user namespaces, nothing shipped turns process isolation off —
  the packaged client exits with Chromium's own sandbox diagnostic instead of running unprotected, and
  `docs/DEPLOY-SBEROS.md` names what to ask administration for. Shipping `--no-sandbox` is out of scope and is not
  requested here; it would need its own product decision.
- Keep `deploy/probe-sberos-linux.sh` (already written, read-only) as the evidence instrument: its report from the
  target laptop decides which sandbox branch applies and is the exit criterion for the qualification task.

No graph behaviour, command surface, wire format or schema changes. Nothing in the renderer, worker or database
layers is modified by this change.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `desktop-cli-runtime`: the offline-launch requirement stops being Windows-only and covers a Linux x86_64 portable
  distribution whose qualification state is stated from executed evidence; **three** requirements are added — a
  portable launch keeps profile and graph inside the deployment folder across application replacement, the desktop
  client must not trade away renderer/process isolation to obtain a launch, and every produced package carries the
  renderer resources of the same build.

## Impact

Affected compatibility levels: none of L0–L8. Desktop/CLI runtime is Phase 11 territory, recorded in
`docs/COMPATIBILITY-MATRIX.md` as sitting outside the L0–L8 ladder with `compatible: false` on a test double, and
this change creates no upstream-execution evidence and relabels nothing. Upstream evidence is not applicable:
packaging and OS sandbox behaviour have no pinned-upstream Logseq analogue to differentiate against, so the exit
criteria are candidate-side only (executed launch on the target host, plus the existing suites re-run per target).

Migration and rollback impact: none. No SQLite schema change, no protocol change, no destructive migration; both
desktop shells open the same `node:sqlite` graph file, and `tests/desktop/cross-shell.spec.ts` regression-checks that
they produce and read the same semantic snapshot of it — note that is semantic equivalence of pages, blocks and
revisions, not a claim about byte-level file layout. Rollback is restoring the previous runtime directory; `data/` and
`profile/` are untouched by
either update or rollback, matching the Windows rule already documented in `docs/DEPLOY-PORTABLE.md`.

Code and tooling touched by implementation: `scripts/package-desktop.mjs`, a new `deploy/Tessera.sh`, new
`docs/DEPLOY-SBEROS.md`, a pointer from `docs/DESKTOP.md`, and one corrected path sentence in `docs/DEPLOY-PORTABLE.md`
whose Verification section currently states an embedded-package path that `tar.exe -tvf` on that same archive
contradicts (tasks 4.7). Build inputs (`scripts/build-desktop.mjs`) are
already platform-neutral. Dependencies added: none; the Electron Linux archive for the pinned version is fetched at
package time. An `apps/desktop/src/main.ts` edit is **not** in this carrier's scope: the client already shows the
active graph location (`apps/desktop/src/main.ts:134`) and already turns a failed graph open into an explained
startup error instead of another location (`apps/desktop/src/main.ts:146-147`), so no new code is planned there. If
implementation ever shows that a sandbox refusal path needs one, that edit requires a design amendment and
a fresh PRE gate under this control record — see design D3.

Process: this is not a roadmap phase and does not reopen an archived one; `NEXT_PHASE_ALLOWED` stays false.
