# Tasks

Ordering note: the observable behavior of this change is already expressed as BDD
(`tests/bdd/features/electron-desktop.feature`, `@electron-desktop`) and as an executable Playwright scenario
(`tests/desktop/cross-shell.spec.ts`), both currently red on this host for the recorded environment reason.
Section 1 captures that red state before any edit; no assertion is weakened anywhere in this change.

Count provenance: every pass/skip count quoted in the proposal, design and `docs/VERIFICATION-LEDGER.md`
("e2e 13 passed / 1 skipped", "desktop 9 passed / 1 failed", "parity 34 passed / 1 failed") comes from the
ledger's 2026-10-07 run record and was NOT re-measured during planning or PRE review — the PRE pass was
read-only and executed no suite. Section 1 re-captures them verbatim on this host; where a re-captured count
differs from the quoted one, the re-captured number wins and the older quote is corrected rather than kept.

Scope repair (2026-10-07, operator-approved). Once task 2.1 let the scenario execute for the first time, it
failed on the driver's stale UI model, not on a shell divergence — see design D6 for the evidence. Task 2.4
adds the driver retarget that this discovery requires; every other task is unchanged and no compared intent
is dropped.

Second scope repair (2026-10-07, operator-approved). The PRE review of that repair found that the frozen main
spec still asserts a retired keyboard contract — `openspec/specs/editor-ui/spec.md:9-13` "Enter splits a
focused block" and `:76-80` "Keyboard editing" — while every green suite asserts a line inside the block
(design D7). Rather than have the driver silently contradict an active requirement, this change also carries
an `editor-ui` delta (`specs/editor-ui/spec.md`, written with this planning repair) that retires the stale
requirement by name, restates its surviving obligation verbatim, and corrects the second requirement's scenario
content — and registers the deviation as `TESSERA-RICH-BLOCK-KEYBOARD` (task 4.5);
`openspec/specs/editor-ui/**` joined `PROCESS_CONTROL_SCOPE` for that purpose alone. No product code moves.

Third and fourth scope declarations (2026-10-07, operator-approved during the PRE review; see its
MUST-FIX M4/M5 and `evidence/operator-scope-decisions-2026-10-07.md` Decisions 4–5): `docs/DESKTOP.md` joined
`PROCESS_CONTROL_SCOPE` so its stale "Enter splits blocks" sentence can be corrected (task 4.6), and this
change's future archive directory is listed in `PROCESS_CONTROL_SCOPE` in advance, following the Phase 10–13
precedent, so that archiving registers as no drift. The review's other findings are folded into tasks 2.4
(in-driver non-triviality assertions, `test.setTimeout` only), 4.1 (stale L5 fixture description) and 4.3/5.6
(precise post-archive gate prediction).

Gate sequencing (per `docs/PHASE-QUALITY-GATES.md`): the regenerated PRE report is written after the control
record holds its final pre-implementation content, and afterwards only the `docs/phase-control/CURRENT_PHASE.md`
fingerprint inside existing reports may be refreshed — never a conclusion, precondition or `gateStatus`. A
report records the reviewer class that actually produced it: an ineligible fresh review is discarded and
re-run, never re-labelled, and `REVIEW_MODEL` (DeepSeek tier 3) stays as declared.

## 1. Red baseline before any edit

- [x] 1.1 Capture the unmodified desktop-suite failure verbatim into `openspec/changes/qualify-release-scope-evidence/evidence/red-baseline-2026-10-07.md` (expected: `tests/desktop/client.spec.ts` green, `cross-shell` failing at the Chromium launch with no downloadable engine). Verify: `pnpm build:desktop` followed by `pnpm test:desktop`.
- [x] 1.2 Record the BDD failure in the same evidence file with its scenario counts. Verify: `pnpm test:bdd` (expected single failing `@electron-desktop` acceptance depending on `cross-shell.spec.ts`).
- [x] 1.3 Confirm the empty-browser-cache condition behind the recorded gate instead of trusting the narrative (`docs/VERIFICATION-LEDGER.md` and the control record name the gate but not the cache path, so this check is the primary evidence). Verify: `dir /b "%LOCALAPPDATA%\ms-playwright"` shows only `.links`.
- [x] 1.4 Re-arm the gate for the repaired scope: obtain a fresh read-only PRE review whose honest reviewer class meets `REVIEW_MODEL` (DeepSeek tier 3 — an ineligible review is discarded and re-run, never re-labelled), write the regenerated `evidence/pre-implementation-gate.json` stating that it supersedes the earlier same-day PASS because of the two operator-approved scope repairs, then move the control record to `PHASE_STATUS: IMPLEMENTATION` and refresh only its fingerprint entry in that report. Verify: `pnpm phase:pre` reports `GATE_STATUS: PASS`, and the worktree diff against `BASE_COMMIT` still lands inside the frozen scope union.

## 2. Harness: explicit engine resolution and live-surface driver

- [ ] 2.1 In `tests/desktop/cross-shell.spec.ts`, resolve the web engine channel from `TESSERA_BROWSER_CHANNEL` with default `msedge`, pass it to `chromium.launch({ channel })`, and print the resolved channel plus the launched engine version (`browser.version()`) in the run output, so evidence names and pins the engine that actually ran (design D1/D2, spec scenarios "Host without a bundled engine" and "Operator selects another engine"). Verify: `pnpm test:desktop tests/desktop/cross-shell.spec.ts` prints a `cross-shell web engine channel: msedge` line carrying the version and no longer fails at the launch site; the scenario's own green result is task 2.4's exit criterion.
- [ ] 2.2 Prove the fail-loud scenario by running with a channel that cannot launch, confirming a red run naming the engine and no skipped/passed result for the cross-shell test. Verify: `powershell -NoProfile -Command "$env:TESSERA_BROWSER_CHANNEL='tessera-no-such-engine'; pnpm test:desktop tests/desktop/cross-shell.spec.ts"` exits non-zero, names that engine, and reports no skipped test.
- [ ] 2.3 Document `TESSERA_BROWSER_CHANNEL` (default value and the `chromium` escape hatch) in `.env.example`; add no `test.skip`/`test.fixme` path around the launch. Verify: `pnpm typecheck` passes and `pnpm check:boundaries` stays OK.
- [ ] 2.4 Retarget the `scenario()` driver steps in `tests/desktop/cross-shell.spec.ts` onto the live editor surface (design D6): click-to-activate block, `pressSequentially`, `Ctrl+Enter` commit, selection-bar `Вложить`/`Поднять` for structure, `Enter` asserted as intra-block newline per the `TESSERA-RICH-BLOCK-KEYBOARD` deviation restated by the `editor-ui` delta of this change (design D6/D7), the toolbar `Отменить`/`Повторить` history pair asserted through a `data-depth` flip, `Переместить на страницу` for the cross-page move, and `Поиск` for search asserting BOTH the filtered navigation result count and that the located page actually lands its block. The editing intent must keep a mid-text edit (caret movement to an interior position plus an edit there, mirroring the green `Control+Home`/`Delete` case in `tests/e2e/working-editor.spec.ts`) so logical-position coverage is not quietly lost. Keep both shells' comparison identical — same `/local/editor` snapshot read, same UUID-free content/parent/page normalization, same collapse revision-equality assertion, same deep snapshot equality, same byte-for-byte exported-Markdown equality — drop none of the six compared intents, and add no skip/fixme path. Where a role name is a prefix of another control (for example `Отменить` versus the save-error alert's `Повторить сохранение`), disambiguate the locator instead of dropping the step. The retarget SHALL leave the compared state non-trivial and prove it INSIDE the driver before either comparison runs, as executable assertions rather than a comment (spec scenarios "Compared snapshot is non-trivial" / "Driver follows the shipped editing contract"): in each shell, before its snapshot is read, assert the normalized state contains at least two blocks, at least one block whose parent is another block (created through `Вложить`), the moved block recorded on the `Destination` page, and the interior-caret edit present in that block's content — deep equality over a degenerate one-block tree is not an acceptable substitute, and `toEqual` alone cannot detect the degradation. If the retarget needs an affordance the product does not provide, STOP and record another planning repair — `apps/**` and `packages/**` stay out of this change's scope. Any extra time budget MUST be a `test.setTimeout(...)` inside this spec file: `playwright.electron.config.ts` (`timeout: 60000`, `workers: 1`, no retries, `expect.timeout: 10000`) is outside both scope lists and must not be touched. Verify: `pnpm test:desktop tests/desktop/cross-shell.spec.ts` passes with zero failures.

## 3. Green desktop acceptance and neighbouring suites

- [ ] 3.1 Re-run the whole desktop suite from a fresh build, including the packaged-executable case that `tests/desktop/client.spec.ts` needs. Verify: `pnpm build:desktop`, `pnpm package:desktop`, then `pnpm test:desktop` with zero failures.
- [ ] 3.2 Close the last red BDD gate. The Playwright test title SHALL keep the `cross-shell:` substring that `tests/bdd/features/electron-desktop.feature` greps for, and the evidence must record the BDD run line showing the desktop acceptance actually executed (its `Running 1 test` output), because `tests/bdd/steps/electron-desktop.steps.ts` only asserts a zero exit code and a renamed test would otherwise turn this task green while running nothing. Verify: `pnpm test:bdd` with zero failures.
- [ ] 3.3 Confirm the e2e suite is unaffected by the resolution change, and re-measure rather than quote: record the fresh `pnpm test:e2e` pass/skip counts in the evidence file (the "13 passed / 1 skipped" figure is a ledger quote that the count-provenance rule above has not yet re-captured on this host). Verify: `pnpm test:e2e` completes and its recorded counts are the ones written down, with no new failure against the quoted baseline.

## 4. Release-scope evidence documentation

- [ ] 4.1 Replace the stale 2026-09-15 qualification note in `docs/COMPATIBILITY-MATRIX.md` and add the release-scope table: one row per level L0–L8 with the strongest executed evidence kind, fixtures present, candidate suite, named deviations and the open exit gate; transcribe every evidence kind from the executed parity reports so `properties-classes`, `tasks-journals`, `query-engine` are the only upstream-executed rows and every other row keeps `compatible: false` / `evidence: test-double`. Two further present-tense claims in that file must be rewritten as history rather than left to contradict the new table: the note itself ("L0–L8 each currently have zero verified upstream parity fixtures"), which also stands inside the Phase 00 status section where a reader meets it first, and the L5 candidate description at `docs/COMPATIBILITY-MATRIX.md:53` advertising "an Enter-to-split fixture" (`tests/fixtures/parity/editor/enter-split.scenario.json`) as if it expressed the shipped editor contract — name it as the retired-contract fixture it is and cross-reference `TESSERA-RICH-BLOCK-KEYBOARD`. Verify: `pnpm test:parity` output matches each transcribed row (spec scenario "Level backed only by a test double") and no sentence in the file still claims zero verified upstream fixtures in the present tense.
- [ ] 4.2 Add the Phase 10–14 status sections to `docs/COMPATIBILITY-MATRIX.md`, matching the ledger's qualification records including the non-executable exits. Verify: `pnpm exec openspec validate --all --strict` stays valid and `pnpm check:specs` stays OK.
- [ ] 4.3 Record this change's gate run in `docs/VERIFICATION-LEDGER.md` with actual command outputs, keeping `UPSTREAM_PARSER_ORACLE_MISSING` and the non-executable exits unrelabelled, and record the expected post-archive gate state precisely: `openspec/changes/archive/2026-10-07-qualify-release-scope-evidence/**` was listed in `PROCESS_CONTROL_SCOPE` in advance (Phase 10–13 precedent), so the move is not a scope drift, and `pnpm check:phase-gate` stays FAIL only because `ACTIVE_CHANGE` then names an archived change that no longer lives under `openspec/changes/` — the terminal end-of-roadmap state, never repaired by widening scopes or editing reports. Verify: numbers quoted in the ledger equal the section 5 command outputs, and a post-archive `pnpm check:phase-gate` run lists no finding other than that terminal-state one.
- [ ] 4.4 Record the engine mitigation in `docs/source-map.md` next to the existing babashka/Maven mitigations: what changed, why Edge keeps the comparison honest (Chromium family), the override path, and an explicit statement that closing the engine gate creates no parity evidence. Verify: delivered artifact reviewed in the POST report checklist (spec scenario "Upstream surface cannot be executed on the host").
- [ ] 4.5 Register the keyboard deviation in the `docs/VERIFICATION-LEDGER.md` named-deviation registry as `TESSERA-RICH-BLOCK-KEYBOARD` (unmodified `Enter` adds a line inside the block, `Ctrl+Enter` commits and exits, where pinned DB-Logseq maps `Enter` to a block split), reword the sentence after that table so it scopes acceptance to the listed deviations instead of claiming none other exists, and cite the archive trail from design D7 (`archive/2026-10-06-rich-block-editor` delta carrying the deviation, the sync/revert pair `1f67a39`/`8b0205f`, and `7f6aa8c` re-importing the retired scenario). The L5 release-scope row from task 4.1 SHALL name both `TESSERA-LOCAL-COLLAPSE` and this id — an L5 row claiming no deviations would contradict `docs/COMPATIBILITY-MATRIX.md`. Verify: the id appears in the ledger registry and in the L5 row, and `pnpm exec openspec validate --all --strict` stays valid.
- [ ] 4.6 Correct the shipped user documentation in `docs/DESKTOP.md:21`, which still states "Enter splits blocks; Tab/Shift+Tab changes nesting" — the first half is exactly the behavior registered as `TESSERA-RICH-BLOCK-KEYBOARD` and the second describes a keyboard path the shipped surface does not use (structure is selection-bar `Вложить`/`Поднять`). Rewrite that sentence to the shipped contract with a pointer to the named deviation, changing no other claim in the file. Verify: the file contains no Enter-splits claim and `pnpm check:specs` stays OK.

## 5. Parity boundary, full verification and gates

- [ ] 5.1 Confirm the parity boundary is untouched: `pnpm test:parity` still reports exactly one failure, Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`, and no test double flips to compatible.
- [ ] 5.2 Run full repository verification with no new failures beyond the recorded parser-oracle blocker. Verify: `pnpm verify`.
- [ ] 5.3 Validate every OpenSpec item. Verify: `pnpm exec openspec validate --all --strict`.
- [ ] 5.4 Run OpenSpec Verify for this change, set `PHASE_STATUS: VERIFICATION` in `docs/phase-control/CURRENT_PHASE.md`, and refresh only the `docs/phase-control/CURRENT_PHASE.md` SHA-256 entry in the existing gate reports (no review conclusion, precondition or `gateStatus` may be edited). Verify: `pnpm check:phase-gate` reports `GATE_STATUS: PASS`.
- [ ] 5.5 Obtain the fresh read-only POST review and write `evidence/post-implementation-gate.json` with executed commands, statuses, `parity`, postconditions and archive eligibility. Verify: `pnpm phase:post` reports `GATE_STATUS: PASS`.
- [ ] 5.6 Archive the change so all three capabilities sync — the two ADDED requirements into `repository-harness` and `compatibility-oracle`, and the `editor-ui` pair (the stale `Editor sends semantic structural intents` retired by name, its obligation restated by `Editor sends explicit structural intentions`, plus the corrected `Local editor persists actual text and structure` scenarios) into the main spec, so the archive prints one removal rather than swallowing it (design D7). After the sync, read `openspec/specs/editor-ui/spec.md` and confirm no requirement asks an unmodified `Enter` to split a block and the added requirement is present, so the repair cannot be lost the way the archived delta lost it. The move relocates the change directory into `openspec/changes/archive/2026-10-07-qualify-release-scope-evidence/`, which task-to-task is already listed in `PROCESS_CONTROL_SCOPE` (Phase 10–13 precedent), so it registers as no drift; `check:phase-gate` then reports only the terminal-state FAIL described in task 4.3, and that stays unrepaired. Verify: `pnpm exec openspec archive qualify-release-scope-evidence --yes` followed by `pnpm exec openspec validate --all --strict`.

## Explicitly out of scope (do not "fix" here)

- `UPSTREAM_PARSER_ORACLE_MISSING` and `openspec/changes/restore-parser-oracle/**` — the parser oracle stays
  blocked on the Maven/PKIX condition and stays a non-active planning handoff.
- The recorded non-executable roadmap exits (Phases 08, 10–14) — they stay open exit gates, never relabelled
  as deviations or as compatibility.
- Any product runtime, graph, worker, editor, plugin, sync or remote-API code.
