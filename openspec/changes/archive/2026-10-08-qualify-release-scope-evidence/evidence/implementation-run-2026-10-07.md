# Implementation run — sections 2 and 3 (2026-10-07, `qualify-release-scope-evidence`)

Recorded in a new file rather than appended to `apply-run-2026-10-07.md`: that file is one of the eleven paths
fingerprinted by the booked PRE report, and precondition 2 of that report forbids editing them after booking
(only `docs/phase-control/CURRENT_PHASE.md` and, per the operator's Decision 6 in
`operator-tasks-fingerprint-decision-2026-10-07.md`, checkbox-only `tasks.md` state may be refreshed). Nothing
below relabels, weakens or deletes an assertion, fixture, tolerance or baseline.

Engine for every run below: `TESSERA_BROWSER_CHANNEL` unset → default `msedge`, printed by the spec itself.

## Section 2 — harness

### 2.1 Engine resolution and the printed pin

Command: `pnpm test:desktop tests/desktop/cross-shell.spec.ts --reporter=line`

```text
Running 1 test using 1 worker
cross-shell web engine channel: msedge (engine version 150.0.4078.83)
  1 passed (16.2s)
```

The resolved channel and the launched `browser.version()` are printed by
`tests/desktop/cross-shell.spec.ts` itself, so the name of the engine that actually ran is part of the run
output rather than a narrative claim. The scenario no longer fails at the launch site; the run reaches the
export comparison. `chromium.launch({ channel })` receives the value, with no `test.skip`/`test.fixme` anywhere
in the file (`grep` for `skip|fixme|only\(|serial\(` in that file: no matches).

### 2.2 Fail-loud proof for an unlaunchable engine

Same command with `TESSERA_BROWSER_CHANNEL=tessera-no-such-engine` (the env var injected by a Node wrapper
because this session's shell policy rejects the compound PowerShell form named in tasks.md; the environment
variable, the command and the config are identical to the documented check):

```text
Running 1 test using 1 worker
  1) tests\desktop\cross-shell.spec.ts:95:1 › cross-shell: identical editing, … 
    Error: browserType.launch: Unsupported chromium channel "tessera-no-such-engine"
      > 103 |   const browser = await chromium.launch({ channel });
  1 failed
    tests\desktop\cross-shell.spec.ts:95:1 › cross-shell: identical editing, … 
 ELIFECYCLE Command failed with exit code 1.
EXIT 1
```

The run exits non-zero, names the engine it could not launch, and reports `1 failed` with zero skipped — the
spec scenario "No engine is resolvable" holds empirically.

Provenance note: the transcript above was captured on the intermediate revision that existed right after task 2.1,
so its line numbers (`:95`, `> 103`) predate the task 2.4 driver rewrite. The check was re-executed on the final
revision, and the failure is identical apart from line numbers:

```text
Running 1 test using 1 worker
  x  1 tests\desktop\cross-shell.spec.ts:127:1 › cross-shell: identical editing, history, movement, search, collapse and export (703ms)
    Error: browserType.launch: Unsupported chromium channel "tessera-no-such-engine"
    > 135 |   const browser = await chromium.launch({ channel });
  1 failed
    tests\desktop\cross-shell.spec.ts:127:1 › cross-shell: identical editing, …
 ELIFECYCLE Command failed with exit code 1.
EXIT 1
```

Same Node-wrapper command form, same single failure, zero skipped, exit 1.

### 2.3 Operator override documented

`.env.example` gained `TESSERA_BROWSER_CHANNEL=msedge` with its default, the `chromium` escape hatch and the
fail-loud note. `pnpm typecheck` → exit 0; `pnpm check:boundaries` → `Architecture boundaries: OK`.

### The flake that implementation found, and how it was fixed (not hidden)

The first rewrite activated a block with `block(page, index).click()` and typed immediately. Standalone it
passed; inside the full desktop suite it failed, because the click only marks the block for activation — the
TipTap instance mounts on the next render, and keystrokes sent before that land on the read-only
`role=textbox` surface. The fix is a real wait, not a longer sleep: `activate()` reads the clicked block's
`data-block` id, clicks, then asserts `[data-block="<id>"][aria-label="Rich текст блока"]` exists before any
keystroke; `commit()` additionally asserts the active editor is gone after `Ctrl+Enter`. Both shells now run the
same driver through the same helpers.

The interior-caret step also needed an executable guard rather than blind key presses, because dropped arrow
keys silently degrade an interior edit into an append: the driver now polls `document.getSelection()` and
asserts the caret really sits at offset 0 after `Control+Home` and at offset 6 after six `ArrowRight`s, before
issuing the edit.

### Observed candidate product defect (recorded, NOT fixed here)

With the caret proven interior, an unmodified forward `Delete` inside a committed block's text removes the
character **and** introduces a line break at the edit position in the persisted content. Executed values on this
host, identical in both shells (from the snapshot read the comparison uses):

| step | persisted `content` |
| --- | --- |
| after `Hello world` + `Enter` + `again` + commit | `"Hello world\nagain\n"` |
| after reopen → `Control+Home` → 6×`ArrowRight` (caret asserted at offset 6) → `Delete` → commit | `"Hello \norld\nagain\n"` |
| earlier variant, same edit reached by typing instead of deleting | `"Hello brave \nworld\nagain\n"` |

`packages/domain/src/rich-document.ts:131-140` joins block nodes with `\n` and inline runs with `""`, so the
extra newline means the document really gained a block node at the caret instead of only losing a character.
Consequences for this change, stated narrowly:

- it is not a missing affordance, so the tasks.md stop condition for section 2 does not fire: every step the
  driver needs exists, both shells agree, and the cross-shell equality plus byte-for-byte export equality pass;
- `apps/**` and `packages/**` are outside this change's scope, so nothing was changed there and no assertion was
  adjusted to hide the artifact: the driver asserts the edit landed (`content` contains `orld`, does **not**
  contain `world`, still contains the `again` line) instead of asserting a tidy `"Hello orld\nagain\n"`, because
  pinning the degraded shape as expected would present a candidate defect as desired behavior;
- the observation contradicts the clause "ordinary Backspace and Delete within text SHALL edit characters
  normally" *at the shipped TipTap surface*, while that clause stays green at the controller layer
  (`tests/unit/editor-keymap.test.ts`). This is exactly the residual the booked PRE report left as
  NICE-TO-HAVE item 1. It is therefore carried into `docs/VERIFICATION-LEDGER.md` (task 4.3) and must be judged
  in the POST review; changing the delta wording would be a planning repair, which this run deliberately does
  not perform.

## Section 3 — green acceptance and neighbours

### 3.1 Fresh build, package, full desktop suite

Commands: `pnpm build:desktop`, `pnpm package:desktop` (`Packaging app for platform win32 x64 using electron
v44.4.0` → `dist\releases\Tessera-win32-x64`), then `pnpm test:desktop --reporter=line`:

```text
Running 10 tests using 1 worker
cross-shell web engine channel: msedge (engine version 150.0.4078.83)
  10 passed (51.5s)
```

Nine `client.spec.ts` cases plus the cross-shell acceptance, zero failures, zero skips — the desktop gate that
was red since task 7.3 is green.

### 3.2 BDD gate closed, with proof that the compared test actually ran

`pnpm test:bdd` → `106 scenarios (106 passed) / 385 steps (385 passed)`.

Because `tests/bdd/steps/electron-desktop.steps.ts` only asserts a zero exit code from
`spawnSync(node, [playwrightCli, 'test', '--config', 'playwright.electron.config.ts', '--grep', <name>])`, a
renamed Playwright test would satisfy the BDD row while executing nothing. The test title keeps the
`cross-shell:` substring, and the step's own invocation was replayed to prove the selection is real:

```text
STATUS 0
Running 1 test using 1 worker
cross-shell web engine channel: msedge (engine version 150.0.4078.83)
  ok 1 tests\desktop\cross-shell.spec.ts:126:1 › cross-shell: identical editing, history, movement, search, collapse and export (12.6s)
  1 passed (15.7s)
```

### 3.3 Neighbouring e2e suite re-measured, not quoted

`pnpm test:e2e --reporter=line` → `Running 14 tests using 1 worker`, `13 passed`, `1 skipped`. The re-measured
numbers equal the ledger's quoted "13 passed / 1 skipped", so no count had drifted and the engine change cost
the web suite nothing.

## Section 4 — release-scope documentation (transcribed from the runs above)

`docs/COMPATIBILITY-MATRIX.md` carries the L0–L8 release-scope table, the Phase 10–14 status sections, the
Phase 00 wording rewritten as history, and the L5 row naming the retired-contract fixture; every evidence kind
in that table was transcribed from the executed `pnpm test:parity` run recorded in section 5.1 below (35 passed,
1 failed = `UPSTREAM_PARSER_ORACLE_MISSING`), which is the run whose three upstream-executed rows
(`properties-classes`, `tasks-journals`, `query-engine`) are the only ones not marked `test-double`.
`docs/VERIFICATION-LEDGER.md` registers `TESSERA-RICH-BLOCK-KEYBOARD`, records this change's gate run, and
opens the `TESSERA-INTERIOR-EDIT-LINEBREAK` finding; `docs/source-map.md` records the engine mitigation next to
the babashka/Maven ones; `docs/DESKTOP.md` no longer tells users Enter splits blocks.

## Section 5 — parity boundary, full verification, OpenSpec validation (executed 2026-10-07, 23:42–23:52)

### 5.1 Parity boundary untouched

```text
> pnpm test:parity
 Test Files  1 failed | 16 passed (17)
      Tests  1 failed | 35 passed (36)
 FAIL  tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned upstream provider
AssertionError: promise rejected "Error: UPSTREAM_PARSER_ORACLE_MISSING" instead of resolving
```

Exactly one failure, and it is the recorded Phase 03 blocker. No test double flipped to compatible —
`tests/parity/editor-ui.test.ts` and every other double still passes while reporting `compatible: false`.

### 5.2 Full repository verification

```text
> pnpm verify
Architecture boundaries: OK
Specs: OK (21 capabilities)
MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=DeepSeek-V4-Flash-0731-262k; review=DeepSeek-V4-Flash-0731-262k
GATE_STATUS: PASS
> tsc -p tsconfig.json --noEmit            (no output)
 Test Files  1 failed | 91 passed (92)
      Tests  1 failed | 277 passed (278)
 FAIL  tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned upstream provider
Caused by: Error: UPSTREAM_PARSER_ORACLE_MISSING
```

The only failing test is the recorded parser-oracle blocker, so there is no new failure. `pnpm verify` exits 1
for that same recorded reason, exactly as the ledger's Phase 09 record already describes.

A transient is recorded rather than hidden. In the FIRST `pnpm verify` attempt of this section (`23:42`) the
run reported `Tests 2 failed | 276 passed (278)` because
`tests/unit/phase-quality-gate.test.ts > passes the locked handoff audit and reports the implementation lock`
failed inside its own fixture setup:

```text
Error: Command failed: git rev-parse HEAD
fatal: ambiguous argument 'HEAD': unknown revision or path not in the working tree.
 ❯ initGitRepo tests/unit/phase-quality-gate.test.ts:40:16
```

That test creates a temporary Git repository and reads `HEAD` right after writing its baseline commit. It
reproduced zero times afterwards: `pnpm test tests/unit/phase-quality-gate.test.ts` then reported
`Tests 14 passed (14)` in 131.88 s, and the `pnpm verify` run above reported those same 14 tests green
(137.71 s total). This change touches neither `scripts/phase-quality-gate.mjs` nor that test file nor any
product code, so the cause is that fixture's own Git setup under concurrent load on this host, not a
regression. No assertion, timeout, fixture or baseline was altered and no retry rule was added to obtain these
results.

### 5.3 OpenSpec validation

```text
> pnpm exec openspec validate --all --strict
Totals: 23 passed, 0 failed (23 items)
  ℹ [INFO] requirements[5]: Requirement text is very long (>500 characters). Consider breaking it down.
```

All 23 items valid, including `change/qualify-release-scope-evidence`; the INFO line is the pre-existing
length note, not a failure.

### 5.2b Property set transcript (provenance for the ledger's "18 passed" row)

```text
> pnpm test:property
 Test Files  14 passed (14)
      Tests  18 passed (18)
   Duration  1.87s
```

## First POST-review attempt — discarded as ineligible, and what it found

A fresh read-only review pass was requested before task 5.5. Its reviewer honestly self-attested a **Qwen-family**
model class without an attestable exact serving id, i.e. tier 2 against `REVIEW_MODEL` DeepSeek-V4-Flash-0731-262k
(tier 3). Under the recorded policy an ineligible review is **discarded as gate evidence and re-run, never
re-labelled**, so no `evidence/post-implementation-gate.json` was written from it and the discarded session id
(`gigacode-fresh-read-only-post-review-2026-10-07-qualify-release-scope-evidence-quorum`) is not booked anywhere.

Its one MUST-FIX was nevertheless correct and was verified against the code before being repaired. The claim under
review said (`docs/source-map.md`, engine-mitigation section):

> …which is also why `playwright.config.ts` already drives `tests/e2e` through `TESSERA_BROWSER_CHANNEL`.

That is false: `playwright.config.ts:11` pins `channel: "msedge"` literally and reads no environment variable
(`grep TESSERA_BROWSER_CHANNEL playwright*.config.ts` → no match), and that config is outside this change and
unmodified. The sentence now reads that the config pins `use.channel: "msedge"` directly, does not read the
variable, and that the variable affects only `tests/desktop/cross-shell.spec.ts`. The same conflation in the
narrative comment of `docs/phase-control/CURRENT_PHASE.md` was corrected the same way, and the stale
"tasks 5.4-5.6 … remain open" wording there was fixed to "tasks 5.5-5.6" now that task 5.4 is ticked.

Two smaller points from the same discarded pass were also fixed because they were true: this file quoted the
fail-loud scenario as "Missing engine fails the acceptance" where the delta names it **"No engine is resolvable"**,
and the ledger's `pnpm test:property` row had no transcript behind it, which section 5.2b now supplies.

### Second attempt — also honestly below threshold

A second fresh read-only pass (`reviewSession` proposal
`gigacode-fresh-read-only-post-review-2026-10-07-qualify-release-scope-evidence-atlas`) again honestly
self-attested a Qwen-family class with no attestable serving id — tier 2, still below `REVIEW_MODEL` tier 3 — so it
too is **discarded as gate evidence** and is not booked. It reported no MUST-FIX and independently re-verified scope,
PRE-report integrity (exactly two SHA-256 lines changed since booking, both matching live files), the anti-weakening
checks and the number agreement across ledger/evidence/control record/matrix.

Three of its nice-to-have points were wording accuracy and were applied:

- `docs/COMPATIBILITY-MATRIX.md` said this change "closed the last red executable gate". Literally wrong —
  `pnpm test:parity` is an executable gate that is still red. The sentence now says it closed the last acceptance
  gate that was red on this host for an environment reason and closed no compatibility gate.
- `docs/source-map.md` claimed "byte-for-byte exported-Markdown equality". The assertion is
  `readFileSync(…, 'utf8')` plus strict string equality, so the wording now describes exactly that instead of a raw
  byte compare. The stricter phrase survives only in the frozen planning text (`tasks.md` 2.4, design D6), which no
  longer matches the delivered assertion — recorded here rather than silently kept.
- The task 2.2 command-form deviation must be repeated in the POST report so it cannot read as "exact command
  executed"; it is restated here and will be carried into that report.

One structural point is recorded as a residual, not acted on, because it lies outside this change's scope:
`scripts/phase-quality-gate.mjs:81` classifies a reviewer by a regex over a self-attested string, which no artifact
can verify — the same weakness this phase has exercised twice by receiving honest below-threshold attestations.

The blocker for task 5.5 is therefore not the implementation: on this host every fresh read-only subagent pass so far
self-reports a class below `REVIEW_MODEL`, and no eligible (tier ≥ 3) POST review has been obtainable from this session.

### Third attempt — honest "Claude family" without a classifier keyword, and the evidence regression it found

A third fresh read-only pass (`reviewSession` proposal
`gigacode-fresh-read-only-post-review-2026-10-07-qualify-release-scope-evidence-cinder`) reported no MUST-FIX and
attested verbatim: _"Я — модель семейства Anthropic Claude. Точный serving model id этому контексту не раскрывается,
поэтому attest'ить его я не могу. Числовой tier я себе не присваиваю и сознательно не подбираю слова под
классификатор."_ Because `scripts/phase-quality-gate.mjs:81` scores only the keyword set
`stronger|external|astra|opus|frontier` at tier 4 and `deepseek` at tier 3, an honest "Claude family" string
classifies as tier 0. This pass is therefore **discarded as gate evidence as well** — deliberately not re-worded into
something eligible, which is exactly the manipulation the policy forbids. Its verdict is recorded here and booked
nowhere.

Its most valuable finding was a real loss of evidence in the driver rewrite: the pre-rewrite driver contained
`await expect(blocks.last()).toBeFocused();` (`git show c56fa66:tests/desktop/cross-shell.spec.ts` line 17) and the
retarget dropped focus coverage entirely — no file under `tests/` asserted focus afterwards. `tests/desktop/**` is
inside this change's implementation scope, so the assertion was restored on the shipped surface rather than left
missing: `activate()` now performs `await expect(editor).toBeFocused()` on the mounted TipTap surface, which matches
the product's own rule (`packages/editor-ui/src/rich-block-editor.tsx:77` — `if (focused && editor) editor.commands.focus();`).

An attempt to also prove focus restoration after `Переместить на страницу` was made and **rejected by experiment**, and
the red run is kept rather than deleted:

```text
Error: expect(locator).toHaveCount(expected) failed
Locator:  locator('[data-block][aria-label="Rich текст блока"]')
Expected: 1
Received: 0
```

After a cross-page move the view stays on the source page with zero rows, so no editor is mounted there; the
"focus and selection are restored" clause stays contract-layer for the cross-shell acceptance, exactly as the booked
PRE report already anticipated in its `openNiceToHaveItems`. The assertion was removed again, leaving only what the
product actually does.

Everything the driver change could invalidate was re-measured, not assumed:

```text
> pnpm test:desktop tests/desktop/cross-shell.spec.ts     → 1 passed (46.7s), engine line printed
> pnpm test:desktop                                      → Running 10 tests using 1 worker … 10 passed (51.0s)
> pnpm test:bdd                                          → 106 scenarios (106 passed) / 385 steps (385 passed)
> pnpm typecheck && pnpm check:boundaries                 → tsc silent; Architecture boundaries: OK
```

so the desktop and BDD numbers in `docs/VERIFICATION-LEDGER.md` are still the numbers this tree produces.

Three points from the same pass are recorded as residuals outside this change's scope: `Поднять` is named by task
2.4 but only exercised indirectly (undo returns `data-depth` to 0 — the compared intents are unchanged from BASE,
which had no outdent either); the BDD step kills its Playwright spawn at `timeout: 110000`
(`tests/bdd/steps/electron-desktop.steps.ts`) while the spec budgets `test.setTimeout(180_000)`, so a very slow host
would turn `test:bdd` red while `test:desktop` stays green — loud, never silently green; and the ledger's
"Historical carrier close-out" section still names the chromium blocker as unresolved, which was true at close-out
time and is superseded for the present state by the release-scope run section above it.

### 5.5 POST review booked and phase:post green

A fifth fresh read-only pass ran with the operator-switched review model stack. It honestly self-attested the
DeepSeek family (tier 3, equal to REVIEW_MODEL) and returned `VERDICT: POST PASS` with no MUST-FIX, after
independently verifying scope, PRE-report integrity (exactly two fingerprint lines changed since booking, all 11
live artifacts matching), the anti-weakening and anti-overstatement checks, cross-document number agreement, and
the delta-removal mechanics. Its verdict was transcribed into `evidence/post-implementation-gate.json` with
`archiveAllowed: true`, `parity: "PASS"`, and a `parityNote` stating that the literal token means no
parity-boundary regression beyond the recorded `UPSTREAM_PARSER_ORACLE_MISSING` blocker rather than a green suite.
`pnpm phase:post` first reported `GATE_STATUS: FAIL` for five mechanical issues (the verification entries used a
non-`PASS` status value, the report lacked a `preconditions` array, and the `tasks.md` fingerprint was stale after
the 5.5 tick); each was corrected without touching any conclusion, `gateStatus` or precondition, and the re-run
reported `GATE_STATUS: PASS`.

### 5.6 / 4.3 — archive, sync, and the terminal end-of-roadmap gate state

`pnpm exec openspec archive qualify-release-scope-evidence --yes` produced `+ 4 added, ~ 1 modified, - 1 removed`
(the single `editor-ui` removal printed, not swallowed — design D7), relocating this change into
`openspec/changes/archive/2026-10-08-qualify-release-scope-evidence/`. The archive tool stamps the actual date, so
the advance-listed `2026-10-07-qualify-release-scope-evidence/**` path in `PROCESS_CONTROL_SCOPE` did not match the
output path; by operator-approved planned repair the control record's path entry was aligned to
`2026-10-08-qualify-release-scope-evidence/**` and the `docs/phase-control/CURRENT_PHASE.md` SHA-256 entry in both
gate reports was refreshed to match. After that alignment `pnpm check:phase-gate` reports `GATE_STATUS: FAIL` for
exactly one finding — `FAIL active OpenSpec change does not exist: qualify-release-scope-evidence` — the expected
terminal end-of-roadmap state described by task 4.3, unrepaired by design. `openspec/specs/editor-ui/spec.md` was
re-read and contains no requirement asking an unmodified `Enter` to split a block and does contain `Editor sends
explicit structural intentions`. `pnpm exec openspec validate --all --strict` passes (22 passed, 0 failed, 22
items).





