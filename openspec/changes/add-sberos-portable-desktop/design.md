## Context

See `proposal.md - Why` for motivation. Current state that shapes the approach:

- `scripts/build-desktop.mjs` is already target-neutral: it builds the renderer into `dist/desktop/web` and bundles
  main, worker and preload for `node22`. Only `scripts/package-desktop.mjs` is Windows-bound — it looks for
  `electron-v44.4.0-win32-x64.zip` in the local Electron cache (`:9`), passes `platform: 'win32', arch: 'x64'` to
  `@electron/packager` and archives with `tar.exe` (`:23`, `:24`).
- Where the renderer resources actually land inside a package — measured 2026-10-10 with `tar.exe -tvf` on the shipped
  Windows archive: `@electron/packager` copies `dist/desktop` into `<release>/Tessera-win32-x64/resources/app/`, so
  the renderer tree is `Tessera-win32-x64/resources/app/web/index.html` plus `.../web/assets/*`, and
  `apps/desktop/src/main.ts:15` (`root` next to `main.mjs`) feeding `join(root, 'web')` at
  `apps/desktop/src/main.ts:112` is what makes that nesting load-bearing. The same
  listing carries directory members (`drwxrwxrwx` for `resources/app/`, `web/`, `web/assets/`), so an archive member
  count can never equal a file count and any comparison must compare regular-file paths.
- The state locations are already overridable and platform-neutral: `apps/desktop/src/main.ts:13` applies
  `TESSERA_USER_DATA`, `apps/desktop/src/main.ts:146` applies `TESSERA_GRAPH_PATH` otherwise defaults to
  `<userData>/graphs/default/graph.sqlite`; `packages/desktop-cli-runtime/src/editor-host.ts:37` creates the graph's
  parent directory. A location that cannot be opened is reported, never replaced: `apps/desktop/src/main.ts:147`
  turns the failure into the startup error the renderer displays, and `apps/desktop/src/main.ts:134` shows the path
  actually in use.
- Measured on 2026-10-10 from this host: `https://github.com/electron/electron/releases/download/v44.4.0/electron-v44.4.0-linux-x64.zip`
  answers HTTP 200 with `content-length: 122922610`, so cross-packaging does not depend on the blocked registry path.
- `deploy/probe-sberos-linux.sh` (already in the tree, syntax-checked with Git's `sh -n`) is the instrument that
  answers the sandbox question on the target host; its report is exit-criterion evidence, not a guess.
- Precedent for the launcher shape: `deploy/Tessera.cmd` plus `docs/DEPLOY-PORTABLE.md`, shipped on 2026-10-10 (commit
  `3afddf5`) after a live run from a throwaway directory.

## Goals / Non-Goals

**Goals:**

- Produce a Linux x86_64 desktop package from the same renderer build as the Windows package, on this Windows host.
- Give that package a launcher with the same state-relocation semantics as the Windows one.
- Keep process isolation non-negotiable: no shipped option disables it, and an unsupported host fails loudly.
- Record which Linux properties were executed on real hardware and which remain unverified, separately.

**Non-Goals:**

- No `.deb`/`.rpm`/AppImage packaging, no system install, no auto-update, no code signing — all of them need rights
  the target account does not have, and none is needed to run a folder of files.
- No `--no-sandbox` or any other isolation-disabling flag, not even as an opt-in environment variable.
- No Node-in-`$HOME` plus browser route, and no server-side `/local/editor` host: out of scope by product decision.
- No CI matrix for Linux and no attempt to run `pnpm test:desktop`/BDD desktop scenarios there inside this change;
  the target laptop is not a build host.
- No change to the graph schema, editor protocol, worker authority or sync surface.

## Decisions

**D1 — one packaging script parameterized by target, not a second script.**
`scripts/package-desktop.mjs` gains `--platform`/`--arch` (defaulting to `win32`/`x64`, so today's command and output
paths keep working unchanged). The Electron archive name, the cache-verification loop and the output directory are
derived from the target instead of being written twice. Alternative considered: a sibling
`package-desktop-linux.mjs` — rejected because the checksum-verified cache logic would then exist twice, and the
divergence risk is the very defect this carrier removes. A third option, electron-builder, is rejected as a new build
dependency for what packager already does.

**D2 — Linux deliverable is `.tar.gz`; the executable bit is restored on the target, because this build host cannot
stamp it for the files that need it.**
Measured on 2026-10-10 on the host that produces these archives: after `tar.exe -a -c -f m.tar.gz Tessera`,
`tar.exe -tvf m.tar.gz` lists the member as `-rw-rw-rw-` — no executable bit, world-writable — and
`tar.exe --mode=0755` is rejected with `Archive format gzip does't have such option`. NTFS carries no Unix permission
bits for `bsdtar` to read, and this build of it offers no way to assert them. The same host does set an exec bit for
`.exe` members (`tar.exe -tvf` on the shipped Windows ZIP lists `Tessera-win32-x64/Tessera.exe` as `-rwxrwxrwx`), so
the accurate statement is narrower and still decisive: **this host stamps no executable bit on the extension-less
binary, the `*.so*` libraries or `chrome-sandbox` — exactly the members the Linux package needs** — and a zip would be
strictly worse for the same reason: modes stripped going in, plus a container format Windows has no portable story
for. The deliverable therefore names the fix instead of pretending the archive solves it, and
`docs/DEPLOY-SBEROS.md` SHALL document, in this order: extract with `tar -xzf`; `chmod -R go-w` over the extracted
tree, because the stored mode is `0666` and a shared laptop must not end up with world-writable binaries; then
`chmod +x` covering the main binary (`Tessera`), `chrome_crashpad_handler`, `chrome-sandbox` where present, every
`*.so*` in the runtime directory, and the launcher. The documented invocation is `sh Tessera.sh` from the deployment
folder where the script sits next to the extracted runtime directory, which runs regardless of the launcher's own
bit. Modes are verified where modes exist — by the executed launch in the qualification group — never by reading a
listing on Windows. `chmod` cannot create the root-owned setuid helper either way, so this decision does not touch
D4's branch analysis. Rejected: shipping the pristine Electron zip next to a second archive for a hand-merged tree
(two artifacts, one manual assembly step, no mode guarantee for our own files); setting modes inside
`@electron/packager` (it copies through the same NTFS).

**D3 — `deploy/Tessera.sh` mirrors `deploy/Tessera.cmd` and stays inert.**
Three behaviors carry over unchanged from the Windows launcher: export `TESSERA_USER_DATA` and
`TESSERA_GRAPH_PATH` only when the caller did not set them, resolve them relative to the script's own directory, and
refuse with a message naming the expected path plus a non-zero exit when the runtime directory is missing. The fourth
is deliberately not a mirror: `deploy/Tessera.cmd` hands off with `start ""` and therefore drops arguments, while the
shell launcher `exec`s the binary with arguments passed through, which is the normal foreground semantics on Linux
and gives the caller exit status. It performs **no** sandbox
preflight: the knobs differ per kernel and security module (`unprivileged_userns_clone` is absent on some kernels,
AppArmor restricts userns on others), so a home-grown check false-negatives more often than it helps. The launcher
execs and lets the client's own diagnostics name what the host lacks. Alternative considered and rejected: preflight
plus automatic fallback to a sandbox-free launch — that silently removes isolation, which the added requirement
forbids.

**D4 — sandbox outcome is read from probe evidence, and only one branch is realistically reachable without admin.**
Branch A: unprivileged user namespaces work (`unshare -Ur true` succeeds) → the packaged client runs unchanged.
Branch B: userns unavailable but a root-owned setuid `chrome-sandbox` is installed system-wide → runs unchanged;
without admin such a helper cannot be created, and an unpackaged copy extracted by an ordinary user is owned by that
user, so Chromium rejects it — realistically branch B means "needs IT". Branch C: neither → the client refuses to
start; the deliverable then names exactly what to request from administration. Whichever branch applies is booked in
the evidence file; the specs and the task breakdown do not change with the answer, which is why this is a decision
recorded rather than an open question.

**D5 — one renderer build feeds every target, proven by hash.**
The evidence step hashes `dist/desktop/web` and compares it against the copy embedded in each produced package. This
is not theoretical: preparing the Windows route on 2026-10-10 meant discarding a ZIP built minutes before the caret
fix (`54eeee8`) because nothing but content could prove freshness. Cross-target byte equality of renderer resources
is the cheap version of that check.

**Authority boundaries and dependency direction.** Nothing here widens either. `scripts/*` remains a dev-only tool
that may read build output; `deploy/*` holds inert assets that are copied to the target. Domain and platform packages
are untouched, React/Electron stay behind `apps/desktop`, and no package starts importing another package's private
`src/*`. The graph worker stays the sole mutable graph authority: relocating `TESSERA_GRAPH_PATH` changes only which
file `node:sqlite` opens at startup, so no second writer appears and no UI store gains write authority.

**Transaction sequence on any mutation path.** Unchanged and not extended: renderer sends a semantic command to
`POST /local/editor`, the host forwards it to the worker, the worker commits one SQLite transaction and advances the
revision, the lock file `<graph>.sqlite.lock` is held exclusively by the owning process for the whole session. This
change adds no mutation path, no new command and no new write.

**Failure and stale/retry semantics.** Unchanged: an unwritable or locked graph path fails at startup with the
explained error the shell already produces (`apps/desktop/src/main.ts:146-147`) and never falls back to another
location;
stale-owner recovery never steals a live pid (`packages/desktop-cli-runtime/src/editor-host.ts` recovery guard);
revision rejection/rebase behavior in sync is untouched because no revisioned flow is touched.

**D6 — the PRE freeze covers planning inputs only; a file this carrier is obliged to edit cannot live in the frozen
map, and proves its pre-change state through Git instead.**
Recorded during the booking pass, before any POST report existed. The booked PRE map
(`evidence/pre-implementation-gate.json`, attempt 5) fingerprinted fourteen paths, three of which this carrier's own
scope sections require it to change: `scripts/package-desktop.mjs` (task 4.2), `docs/DESKTOP.md` (task 4.6),
`docs/DEPLOY-PORTABLE.md` (task 4.7). Machine re-measurement printed **four `STALE` lines and ten `MATCH` lines out of
fourteen**: those three plus `docs/phase-control/CURRENT_PHASE.md`, whose own entry the standing rule rewrites at every
`PHASE_STATUS` flip. Per-path booked-versus-measured digests are tabulated in
`evidence/pre-review-attempts.md` under attempt 6 and are deliberately not duplicated here — this file is itself one of
the fingerprinted paths, so a digest quoted inside it goes stale by being written.
Because `--post` re-validates the PRE report (`scripts/phase-quality-gate.mjs:229`) and
`docs/PHASE-QUALITY-GATES.md:94` admits no exception — «The machine gate recomputes every listed SHA-256 fingerprint. A
stale report is FAIL» — the POST criterion was **ungreenable by construction**, the same defect class attempts 1 and 4
rejected for other reasons. Reverting the three files is not available: tasks 4.2/4.6/4.7 demand their edits. Refreshing
their entries in place is not chosen either, because rewriting a fingerprint until the gate stops complaining is exactly
the alteration of review evidence that `AGENTS.md` forbids.

Decision: the exclusion test is **a task of this carrier naming the file as an edit target** (plus the two entries the
standing re-measure rule already covers), not mere membership in a scope section — scope sections admit
`openspec/changes/add-sberos-portable-desktop/**` as a whole, so a scope-membership test would disqualify the very
planning artifacts under review and leave a map that cannot satisfy the gate's non-empty requirement
(`scripts/phase-quality-gate.mjs:156`). Under that test eleven entries stay: proposal, design, tasks, the delta spec,
`evidence/pre-review-attempts.md`, `deploy/probe-sberos-linux.sh`, `deploy/Tessera.cmd`, `.gitattributes`,
`scripts/phase-quality-gate.mjs`, `scripts/build-desktop.mjs`, `docs/phase-control/CURRENT_PHASE.md`; three are excluded.
Four consequences follow, each checkable:

1. **No equality claim against attempt 5 for surviving entries.** The correction itself rewrote `design.md`, `tasks.md`,
   `evidence/pre-review-attempts.md` and the control record, so four of the eleven surviving entries necessarily differ
   from their attempt-5 values. What is claimed instead is narrower: the map's values are captured by machine pass after
   the last planning-set edit, and from that moment nothing may change them except the two entries the standing rule
   re-measures.
2. **`evidence/pre-review-attempts.md` survives the freeze only under a stated order of operations.** Review verdicts are
   appended verbatim *before* fingerprints are captured — which is how attempts 1–5 were recorded — and the file is not
   edited after its own booking. If any later step ever needs to change it, that is a task naming a frozen file as an
   edit target, and the answer is to remove it from the map in a fresh booking, never to rewrite a digest in place.
3. **Executing a frozen file is not editing it.** `deploy/probe-sberos-linux.sh` stays in the map although group 1 runs it
   on the laptop; if the laptop run shows the instrument itself is wrong, fixing it requires a fresh re-booking first.
4. **The three excluded files are proven by Git, not by hope.** `BASE_COMMIT`
   `3afddf531f887c7ddf7c10cc38f1b9ad47450009` holds their pre-change bytes, and hashing those blobs reproduces the
   attempt-5 values exactly (`evidence/pre-review-attempts.md`), so exclusion loses no auditability; task 4.2 additionally
   froze the behavioral baseline that matters (`evidence/windows-baseline-manifest.md`, identical regular-file manifest
   `894f064fbb8454ea74ac9b572edb1aa8402654b471ca6c8121cd463ad1733c1f`). They return to a fingerprint map in the POST
   report, where implementation is finished and the comparison is meaningful.

Process consequence, authorized verbatim by the operator as «Ремонт в объёме + свежий PRE (рекомендую)»
(`evidence/operator-decisions-2026-10-10.md`, Decision 3): `PHASE_STATUS` returns to `PLANNING` for a fresh read-only
re-booking of the corrected map, then goes back to `IMPLEMENTATION`. The sixth pass issued **PRE FAIL** with five
mustFix — booked verbatim in `evidence/pre-review-attempts.md` — and none of them was edited away: they are corrections
to criteria (a false measurement claim inside this decision, inconsistent entry counts, the self-referential findings
file resolved by consequence 2 above, the `-g "unwritable"` selector that matched no spec, and a drifted line citation in
task 5.5). The seventh fresh read-only pass re-measured each of those five repairs and issued **PRE PASS** with
`mustFix: (none)` and four advisories, every one of them folded into the artifacts before a single digest was captured;
its verdict is booked verbatim in `evidence/pre-review-attempts.md` under attempt 7. Attempt 5's PASS stays on record
untouched — byte-for-byte in `evidence/pre-implementation-gate-attempt5-pass.md`, since the canonical report path holds
only the newest booking — the mustFix history of attempts 1–4 and 6 is unchanged, and the implementation already in the
working tree was disclosed to that reviewer as existing work whose approval is not what the pass was asked about.

## Risks / Trade-offs

- Missing runtime libraries on a hardened desktop (no `libnss3`, `libgbm`, `libgtk-3`, …) → probe reports each loader
  lookup before anything is shipped to the laptop; a MISS is a documented prerequisite for IT, not a guess.
- Security module blocks executing unpackaged binaries from a home directory (probe's exec test) → then no portable
  route exists for this account; the carrier records the blocker instead of shipping a workaround, and the fallback is
  an administrative request.
- Executable modes for the Linux payload cannot survive this build host (measured in D2, which also records that `.exe`
  members do get the bit — the gap is exactly the extension-less binary and the shared objects) → the documented
  extraction sequence fixes them by name (`chmod -R go-w`, then `chmod +x` on the main binary, the crashpad handler,
  `chrome-sandbox` where present, every `*.so*` and the launcher), and the launcher is invoked as `sh Tessera.sh` from
  the deployment folder so a missing bit on the script itself cannot produce a silent failure. The whole sequence is
  proven once, on the target, by the executed launch evidence — not claimed from the archive.
- Wayland sessions can surface IME or cursor differences that none of our suites cover → recorded as unverified in
  `docs/DEPLOY-SBEROS.md` together with the session type printed by the probe; no claim is made.
- Verification asymmetry: the local gates cannot execute Electron on Linux, so "green here" never becomes "qualified
  there" → the docs keep two sections, executed-on-Linux and not-executed, and the target is called qualified only
  after the launch smoke is booked.
- If the host turns out to be branch C, the packaging work yields a package nobody can start → accepted knowingly:
  the packaging parameterization is still needed, the probe costs one minute, and the alternative is shipping an
  unprotected launch.

## Migration Plan

1. On the build host: `pnpm build:desktop` once, then `node scripts/package-desktop.mjs` and
   `node scripts/package-desktop.mjs --platform linux --arch x64`, producing `dist/releases/Tessera-win32-x64/` plus
   its ZIP and `dist/releases/Tessera-linux-x64.tar.gz`. The script is invoked directly because argument forwarding
   through the chained `package:desktop` script is not something this carrier needs to rely on, and building once
   keeps the D5 hash comparison meaningful — a rebuild between the two packaging runs would change `web/` under it.
2. Copy the archive to the laptop (removable media or internal share; the target needs no network, Node or pnpm).
3. Extract with `tar -xzf Tessera-linux-x64.tar.gz` into a writable directory, copy `deploy/Tessera.sh` next to the
   extracted folder, then apply the D2 sequence: `chmod -R go-w` over the tree and `chmod +x` on the main binary, the
   crashpad handler, `chrome-sandbox` where present, every `*.so*` and the launcher. This is always needed, not only
   when the staging filesystem lost permissions — see the measurement in D2.
4. Start with `sh Tessera.sh` from the deployment folder; confirm **Файл → Расположение данных** reports the graph
   under `data/graph.sqlite` inside that folder; create a page and a block, close normally, start again and confirm
   they return.
5. Rollback: replace the runtime directory with the previous one; `data/` and `profile/` are untouched by update and
   by rollback. If the host proves to be branch C, remove the extracted folder — the Windows route and every default
   profile stay as they were.

## Open Questions

- Which sandbox branch the laptop reports. `deploy/probe-sberos-linux.sh` answers it in one run, and by design neither
  the requirement set nor the task list changes depending on the answer.
