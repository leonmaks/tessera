# Implementation run on the build host — 2026-10-10

Everything below was executed on the Windows build host (`C:\Work\gigacode\tessera`) after the PRE gate was booked
(`evidence/pre-implementation-gate.json`, attempt 5, `pass`). **Nothing here was executed on Linux or on SberOS.** The
POSIX-shell measurements run Git-for-Windows' `usr/bin/sh.exe`, which is a POSIX emulation on Windows and is recorded as
such everywhere it is used. Target-host evidence stays in task group 1 and 6 and is still outstanding.

Logs are kept under `dist/` (git-ignored) under the names given per section; the numbers in this file were read out of
those logs, not retyped from memory.

## 1. Fail-first (RED) state of the behavioral contracts

`pnpm test:bdd --tags @portable --format summary` before any production code existed (`dist/bdd-portable-red.log`):

```
4 scenarios (4 failed)
16 steps (5 passed, 7 skipped, 4 failed)
```

Per-scenario reasons, copied verbatim:

| Scenario (feature line) | RED reason |
| --- | --- |
| relocates profile and graph into the deployment folder (`desktop-cli-runtime.feature:66`) | `Error: ENOENT: no such file or directory, copyfile 'C:\Work\gigacode\tessera\deploy\Tessera.sh' -> '...\tessera-bdd-portable-n1Jlsv\Tessera.sh'` |
| carries no isolation-disabling option (`:73`) | `Error: fail-first: deploy/Tessera.sh does not exist yet, so no portable launch contract can be observed` |
| missing runtime directory refused with a non-zero exit (`:78`) | same `ENOENT ... copyfile ... deploy\Tessera.sh` |
| unwritable data location reported with the path it tried (`:84`) | `AssertionError [ERR_ASSERTION]: expected exactly one selected desktop test, got:` / `Error: No tests found` |

The fourth reason is the selection guard from tasks 2.1/3.3 doing its job: at that moment the desktop spec did not exist
yet, the `-g` filter matched nothing, Playwright printed `No tests found`, and the step failed instead of reporting a
passing scenario over an empty selection. Without that guard this scenario would have been green before the behavior it
claims existed.

The unit contract file `tests/unit/portable-launchers.test.ts` failed first for the same missing asset (its own
`fail-first: deploy/Tessera.sh does not exist yet` assertion in four of six cases); after `deploy/Tessera.sh` landed it
reported `Test Files 1 passed (1)` / `Tests 6 passed (6)` (`dist/unit-launchers-2.log`, reproduced by
`dist/unit-launchers-3.log`, `dist/unit-launchers-4.log`).

**Task 3.3 landed GREEN with no production change**, which is the branch the task tells me to book rather than drop: the
alert-naming-the-tried-directory behavior comes from `packages/desktop-cli-runtime/src/editor-host.ts:37`
(`mkdirSync(dirname(input), { recursive: true })`) combined with `apps/desktop/src/main.ts:146-147`, both already
implemented and neither touched by this carrier. Pinned as a permanent regression fixture in
`tests/desktop/client.spec.ts` (`startup failure: graph path cannot be created because its parent is a regular file`);
`pnpm test:desktop -g "graph path cannot be created"` printed `Running 1 test using 1 worker` and `1 passed (5.0s)`, so
exactly one spec executed rather than a filtered-to-zero set.

Addendum (dated transcript, written before the rename): the title later gained the ` (unwritable location)` suffix,
because task 3.3's own `-g "unwritable"` selector matched nothing without it — attempt 6 mustFix 4, repaired in the
title rather than in the criterion. This section deliberately keeps the pre-rename title verbatim, and the selector used
here still resolves: `graph path cannot be created` remains a substring of the current title.

## 2. Green (GREEN) state

| Command | Measured result |
| --- | --- |
| `pnpm test --reporter=dot tests/unit/portable-launchers.test.ts` | `Tests 6 passed (6)` |
| `pnpm test:bdd --tags @portable --format summary` | `4 scenarios (4 passed)` / `16 steps (16 passed)` |
| `pnpm test:bdd --format summary` | `149 scenarios (149 passed)` / `635 steps (635 passed)` = baseline `145/619` + the four scenarios of task 2.1 (+16 steps), arithmetic against `evidence/bdd-baseline.md` |
| `pnpm test:desktop` | `Running 25 tests using 1 worker` … `25 passed (1.6m)` (24 planned + the 3.3 spec) |
| `pnpm test:e2e --workers=1 --retries=0` | `59 passed (5.3m)`, `1 skipped`, zero `[vite] page reload` lines in the log, so the run was not disturbed |

`pnpm verify` (boundaries, specs, phase-gate audit, typecheck, unit/property/parity) is booked in §5.

## 3. Harness findings that changed the product or the tests

These are the measurements that were not predictable from the plan; each one is now reflected either in the shipped
script or in a test.

1. **Git-for-Windows `sh` has no `dirname` on `PATH`.** The first draft of `deploy/Tessera.sh` resolved its own folder
   with `dirname "$0"` and failed on this host with `sh: line 8: dirname: command not found`. The script now uses the
   POSIX builtin expansion (`case $0 in */*) script_dir=${0%/*} ;; *) script_dir=. ;; esac`), which also removes the
   dependency on an external binary on the target. This was a product-side fix driven by a harness observation.
2. **An extension-less stub is only executable if the mode says so.** The stub runtime under
   `<tmp>/Tessera-linux-x64/Tessera` needed `chmodSync(binary, 0o755)` in both harnesses (`tests/unit/portable-launchers.test.ts`,
   `tests/bdd/steps/portable-desktop.steps.ts`). That is the same fact `docs/DEPLOY-SBEROS.md` states as an always-required
   installation step: the archive written here carries no executable bit anywhere (`evidence/archive-modes.md`).
3. **Windows keeps a copied native image mapped briefly after it exits.** The Windows launcher case starts a copy of this
   very `node` process as `Tessera.exe`; deleting the temporary deployment inside `finally` raced the loader and surfaced
   as `Error: EPERM, Permission denied: \\?\C:\Users\MAB0F8~1\...\tessera-launcher-win-qLI8kq` at
   `tests/unit/portable-launchers.test.ts:135` *after* all assertions had passed (it made two test files fail in
   `dist/verify2.log`). `removeDeployment()` now retries `rmSync` for up to 30 s on `EBUSY`/`EPERM`/`ENOTEMPTY`. This is a
   harness defect class, not a product behavior; it is recorded because it produced a red suite.
4. **Temporary paths arrive in 8.3 short form** (`C:\Users\MAB0F8~1\AppData\Local\Temp\…`) while the launcher reports the
   long form, so all path comparisons go through normalization (`toPosix` + case-insensitive trailing-slash trim) instead
   of string equality.
5. **Helper scripts in `dist/` must be `.mjs`** — the repository is ESM, so a `.cjs` helper using `import` fails with
   `SyntaxError` before it can measure anything.
6. **Filters that match nothing can exit `0`.** Confirmed twice: Cucumber prints `0 scenarios` with exit `0`, and
   Playwright prints `No tests found`. Both harnesses now assert the selected count (`4 scenarios`, `Running 1 test`)
   before reading any status.

## 4. Packaging and artifacts (build host)

Measured facts live in their own files; only the conclusions are repeated here.

- `evidence/package-hashes.md` — one renderer build fed both packages: the build-output manifest digest
  `c62fc023d5e121b94c2c83e32dcdbe6d4d986976ce4f0c81972981eb90605c78` equals the manifest of the tree embedded in the
  Windows package **and** of the `Tessera-linux-x64/resources/app/web/` members inside the tar.gz. Artifacts:
  `Tessera-win32-x64.zip` 159 073 414 bytes `e0b2d12d75505f929484b9cf912ad56b3cabffca6a06e4bdd55b4e1234265d0c`;
  `Tessera-linux-x64.tar.gz` 123 793 946 bytes `8fb573ccafb8b3516f73e532b53d80cf67f55a897e2ea945140e4cf3bf397727`.
- `evidence/windows-baseline-manifest.md` — the Windows regular-file manifest taken before the script learned about
  targets and after parameterization are identical: `894f064fbb8454ea74ac9b572edb1aa8402654b471ca6c8121cd463ad1733c1f`
  over 82 regular files. The container bytes differ between runs (135 331 840 vs 159 073 414) because the archive stores
  member timestamps, which is why the manifest, not `certutil`, is the criterion.
- `evidence/archive-modes.md` — every one of the 81 regular members of the tar.gz is stored `-rw-rw-rw-` and every
  directory `drwxrwxrwx`; `chrome-sandbox` is an ordinary file, not setuid. Hence the always-required `chmod -R go-w` plus
  the named `chmod +x` list in `docs/DEPLOY-SBEROS.md`. No environment blocker was hit producing the Linux artifact: the
  pinned Electron `electron-v44.4.0-linux-x64.zip` was resolved from the verified local Electron cache.
- The CLI shape named in tasks 4.3/4.4, `node scripts/package-desktop.mjs --platform linux --arch x64`, is verified as
  the shipping invocation in §6.

## 5. Aggregate gate on the build host

`pnpm verify` was executed twice after the documentation edits, so the booked numbers cover the tree as committed.

Clean run (`dist/verify5.log`, 2026-10-10, Duration `232.97s`), stage by stage exactly as tasks 5.2 states:

| Stage | Output |
| --- | --- |
| `pnpm check:boundaries` | `Architecture boundaries: OK` |
| `pnpm check:specs` | `Specs: OK (21 capabilities)` |
| `pnpm check:phase-gate` | `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k` + `GATE_STATUS: PASS` |
| `pnpm typecheck` | clean (`tsc -p tsconfig.json --noEmit`, no output) |
| `pnpm test` | `Test Files 1 failed \| 104 passed (105)` · `Tests 1 failed \| 401 passed (402)` |

The single failure is the documented environment blocker and nothing else:

```
FAIL  tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned upstream provider
AssertionError: promise rejected "Error: UPSTREAM_PARSER_ORACLE_MISSING" instead of resolving
```

so the non-zero exit of the whole command comes from that one carried Phase 03 blocker. The immediately preceding run is
booked in §8 as disturbed by this session's own concurrency rather than being dropped from the record.

## 6. Literal CLI shape of tasks 4.3/4.4

The shipping invocation named in those tasks was re-run on its own, against the same untouched renderer build:

```
node scripts/package-desktop.mjs --platform linux --arch x64
```

Measured afterwards (`dist/pkg-cli.log`, `dist/cli-shape-linux.json`):

| Check | Value | Booked comparison |
| --- | --- | --- |
| regular files under `Tessera-linux-x64/` | 81 | 81 (`evidence/package-hashes.md`) |
| whole-bundle manifest digest | `1efa5eec69ca8cd780a6633e9d8d46075be1e0a9c3ccec9191889c48de17f398` | identical |
| embedded renderer manifest digest (paths relative to `resources/app/web`) | `c62fc023d5e121b94c2c83e32dcdbe6d4d986976ce4f0c81972981eb90605c78` | identical to the build output and to the Windows package |
| container size | 123 793 979 bytes | booked 123 793 946 bytes |

So the shorthand form (`linux-x64`) and the flag form (`--platform linux --arch x64`) produce the same content; only the
container bytes move, which is the member-timestamp effect already recorded in
`evidence/windows-baseline-manifest.md` and the reason the manifest is the criterion there. Per-file renderer hashes as
embedded by the flag form: `index.html` `eb27ae6748d9c795119ac6c0f725887f6c84d76437a7bc27148b51e66c3805fb`,
`assets/index-YUf6Jxmr.css` `9728c4c30b9ea89c838f42678308c971408d3fce360d564922689ab8902ae05f`,
`assets/index-DNxTCBdB.js` `819f746308a5f2159b41fd3b89923360be126e441f4e1df4971d158babe2a4df`.

## 7. Task 5.5 sequence — build inputs and desktop suite in the prescribed order

Executed as one chain, no other write-heavy job running:

```
pnpm build:desktop
node scripts/package-desktop.mjs
pnpm test:desktop
```

(`dist/t55.log`) → `Running 25 tests using 1 worker` … **`25 passed (1.6m)`** — 24 specs planned at design time plus the
one added by task 3.3, executed rather than filtered to zero.

The packaging step of that chain is the third time this host packed the Windows target during this carrier, which makes
the stability claim concrete instead of rhetorical:

| Measured on the fresh `Tessera-win32-x64` output | Value | Compare with |
| --- | --- | --- |
| regular files | 82 | 82 (baseline) |
| sorted regular-file manifest digest | `894f064fbb8454ea74ac9b572edb1aa8402654b471ca6c8121cd463ad1733c1f` | identical to the pre-parameterization baseline |
| ZIP size | 159 073 414 bytes | same size as booked |
| ZIP SHA-256 | `1cef31e81d04c772f07e920a29f9c049065cde1e24455fe42e792a8faf84403f` | differs from the booked `e0b2d12d75505f929484b9cf912ad56b3cabffca6a06e4bdd55b4e1234265d0c` |

Same manifest, different container hash: the ZIP stores each member's timestamp, so an archive SHA is not a compatibility
criterion across packager runs even when the size happens to coincide. That is precisely why tasks 4.2/4.4 name the
per-file manifest as the criterion, and it is the reason nobody should re-check this carrier with `certutil` on the ZIP.

## 8. Run disturbed by this session's own concurrency (booked, not hidden)

The first full-suite run after the documentation edits (`dist/verify4.log`) came back with **two** failures instead of
the one permitted parity failure:

```
FAIL tests/unit/phase-quality-gate.test.ts > phase quality gate > passes the locked handoff audit and reports the implementation lock
Error: Command failed: git -c user.email=test@example.com -c user.name=test commit -q -m fixture baseline
    at initGitRepo tests/unit/phase-quality-gate.test.ts:41:5
```

The cause is attributable to this session, not to the product: the Linux packaging step (≈124 MB, tens of thousands of
file writes into `dist/releases`) was deliberately launched **while** that suite was executing, and the fixture test
above creates throwaway Git repositories under `%TEMP%` and commits into them — the operation most sensitive to exactly
that kind of I/O pressure. The same 16 fixtures passed in the run booked in §5 and pass again there. Per the carrier's
own rule for disturbed runs (tasks 5.3 states it for e2e, the principle is the same), the disturbed run is void and both
attempts are booked; the criterion stays "exactly one failing test" and is not loosened. Lesson recorded for future
sessions of this project: never launch a packaging step while a test suite is executing on this host.

## 9. What is still open at this checkpoint

- Nothing has been executed on Linux. `docs/DEPLOY-SBEROS.md` keeps «Executed on Linux: Nothing yet.», so SberOS is
  documented and automated-tested-but-not-qualified; `docs/DESKTOP.md` still names Windows x64 as the only qualified
  desktop route.
- Tasks 1.1–1.3 wait for the operator's `sh deploy/probe-sberos-linux.sh` report from the laptop, which alone decides the
  sandbox branch (A/B/C) and any library prerequisites for IT. Group 6 (executed qualification) waits for the same machine.
- Control-plane: closed at this checkpoint by §10 (attempt 7 issued PRE PASS on the corrected freeze map and the status is
  back to `IMPLEMENTATION`); what remains is group 7 — fresh read-only POST review, `pnpm phase:post`,
  `openspec validate --all --strict`, archive and `desktop-cli-runtime` sync.
- The single red test remains the carried `UPSTREAM_PARSER_ORACLE_MISSING` environment blocker (`restore-parser-oracle`).

## 10. Re-booking pass for the corrected freeze map (tasks 8.4/8.5, design D6)

Run after attempt 7 issued **PRE PASS** (`mustFix: (none)`, four advisories, verdict booked verbatim under attempt 7 in
`evidence/pre-review-attempts.md`) and after the four advisories were folded into the artifacts. Every number below comes
from the machine passes `dist/book-attempt5-archive.mjs`, `dist/book-attempt7.mjs`, `dist/tamper-check.mjs` and
`dist/refresh-two-entries.mjs`; no hex string was carried by hand.

Order of operations, which is the point of the exercise: verdict first, digests second, booking third.

| Step | Measured |
| --- | --- |
| Attempt-5 report preserved before the canonical path is overwritten | `evidence/pre-implementation-gate-attempt5-pass.md`, byte-for-byte copy of the old report; SHA-256 of the copied bytes `29842be100edaf8fe27ba86b7a0203f16b7a92083deb6bd0a1856b94b8c718cc`, read back as `reviewAttempt=5`, `gateStatus=PASS`, `entries=14` |
| Excluded entries re-proven through Git rather than trusted | `EQUAL scripts/package-desktop.mjs base=1628B 39853f382962… attempt5=39853f382962… (task 4.2)`, `EQUAL docs/DESKTOP.md base=5956B b535c580f4c7… attempt5=b535c580f4c7… (task 4.6)`, `EQUAL docs/DEPLOY-PORTABLE.md base=8510B 42bec7ba3416… attempt5=42bec7ba3416… (task 4.7)` — the script throws if any of the three stops matching |
| New map captured | `KEEP_COUNT=11 STALE5=4 MATCH5=7`; the four differing survivors are exactly `design.md`, `tasks.md`, `evidence/pre-review-attempts.md`, `docs/phase-control/CURRENT_PHASE.md` — the files the repair itself had to rewrite, as design D6 consequence 1 states. Sizes at capture: proposal 5208 B, design 19994 B, tasks 22207 B, delta spec 5961 B, attempts 42019 B, probe 2457 B, `Tessera.cmd` 679 B, `.gitattributes` 211 B, gate script 13661 B, `build-desktop.mjs` 1013 B, control record 74005 B |
| PRE gate while `PHASE_STATUS=PLANNING` | `node scripts/phase-quality-gate.mjs --pre` → `GATE_STATUS: PASS`, exit 0 |
| Freeze still bites | `.gitattributes` digest rewritten to sixty-four zeroes → `GATE_STATUS: FAIL`, exit 1, single finding `stale fingerprint for .gitattributes`; restoring the saved bytes reported `restored byte-identical: true` and the next run printed `GATE_STATUS: PASS` again |
| Flip back to `IMPLEMENTATION`, before the entry refresh | `--pre` → `GATE_STATUS: FAIL` with three findings: `PRE gate requires PHASE_STATUS=PLANNING` plus `stale fingerprint for` exactly `openspec/changes/add-sberos-portable-desktop/tasks.md` and `docs/phase-control/CURRENT_PHASE.md` — the two the standing rule owns, and nothing else |
| Machine refresh of those two entries only | `refreshed  openspec/.../tasks.md cd2f46829e00ede6…`, `refreshed  docs/phase-control/CURRENT_PHASE.md e936777099c73f5f…`, guard output `refreshed 2 entries; entries=11; reviewAttempt=7` (the script refuses to touch any other key or change the report shape) |
| After the refresh | `--pre` → one finding only, `PRE gate requires PHASE_STATUS=PLANNING`, and **zero** fingerprint findings; `--audit` → `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k` + `GATE_STATUS: PASS` |

The `--pre` FAIL after the flip is not a defect and is not presented as a PASS: with `PHASE_STATUS=IMPLEMENTATION` that
mode can never be green (`scripts/phase-quality-gate.mjs:224`), while it still re-validates every fingerprint — which is
exactly the property `docs/PHASE-QUALITY-GATES.md:98` asks the regeneration to preserve. The green `--pre` belongs to the
moment the status legitimately read `PLANNING`, and the report will be re-validated once more by `--post`.

Advisory disposition, all before fingerprints: temporal marker «measured at booking time» in task 8.1; the attempt-5
report retained separately and attempt 5 added to `priorAttempts`; an addendum in §1 explaining that the dated transcript
quotes the pre-rename spec title and that its `-g "graph path cannot be created"` selector still resolves. The fourth
advisory needed no artifact — group 1 evidence is absent because the operator's laptop report has not arrived, and no
document names a branch.

