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

## 1. Red baseline before any edit

- [ ] 1.1 Capture the unmodified desktop-suite failure verbatim into `openspec/changes/qualify-release-scope-evidence/evidence/red-baseline-2026-10-07.md` (expected: `tests/desktop/client.spec.ts` green, `cross-shell` failing at the Chromium launch with no downloadable engine). Verify: `pnpm build:desktop` followed by `pnpm test:desktop`.
- [ ] 1.2 Record the BDD failure in the same evidence file with its scenario counts. Verify: `pnpm test:bdd` (expected single failing `@electron-desktop` acceptance depending on `cross-shell.spec.ts`).
- [ ] 1.3 Confirm the empty browser cache claim recorded in `docs/source-map.md` instead of assuming it. Verify: `dir /b "%LOCALAPPDATA%\ms-playwright"` shows only `.links`.

## 2. Harness: explicit engine resolution (implementation)

- [ ] 2.1 In `tests/desktop/cross-shell.spec.ts`, resolve the web engine channel from `TESSERA_BROWSER_CHANNEL` with default `msedge`, pass it to `chromium.launch({ channel })`, and print the resolved channel in the run output so evidence names the engine that ran (design D1/D2, spec scenarios "Host without a bundled engine" and "Operator selects another engine"). Verify: `pnpm test:desktop` reports the cross-shell test executing and passing with the channel line present.
- [ ] 2.2 Prove the fail-loud scenario by running with a channel that cannot launch, confirming a red run naming the engine and no skipped/passed result for the cross-shell test. Verify: `powershell -NoProfile -Command "$env:TESSERA_BROWSER_CHANNEL='tessera-no-such-engine'; pnpm test:desktop"` exits non-zero and names the engine.
- [ ] 2.3 Document `TESSERA_BROWSER_CHANNEL` (default value and the `chromium` escape hatch) in `.env.example`; add no `test.skip`/`test.fixme` path around the launch. Verify: `pnpm typecheck` passes and `pnpm check:boundaries` stays OK.

## 3. Green desktop acceptance and neighbouring suites

- [ ] 3.1 Re-run the whole desktop suite from a fresh build, including the packaged-executable case that `tests/desktop/client.spec.ts` needs. Verify: `pnpm build:desktop`, `pnpm package:desktop`, then `pnpm test:desktop` with zero failures.
- [ ] 3.2 Close the last red BDD gate. Verify: `pnpm test:bdd` with zero failures.
- [ ] 3.3 Confirm the e2e suite is unaffected by the resolution change. Verify: `pnpm test:e2e` keeps its previous pass/skip counts.

## 4. Release-scope evidence documentation

- [ ] 4.1 Replace the stale 2026-09-15 qualification note in `docs/COMPATIBILITY-MATRIX.md` and add the release-scope table: one row per level L0–L8 with the strongest executed evidence kind, fixtures present, candidate suite, named deviations and the open exit gate; transcribe every evidence kind from the executed parity reports so `properties-classes`, `tasks-journals`, `query-engine` are the only upstream-executed rows and every other row keeps `compatible: false` / `evidence: test-double`. Verify: `pnpm test:parity` output matches each transcribed row (spec scenario "Level backed only by a test double").
- [ ] 4.2 Add the Phase 10–14 status sections to `docs/COMPATIBILITY-MATRIX.md`, matching the ledger's qualification records including the non-executable exits. Verify: `pnpm exec openspec validate --all --strict` stays valid and `pnpm check:specs` stays OK.
- [ ] 4.3 Record this change's gate run in `docs/VERIFICATION-LEDGER.md` with actual command outputs, keeping `UPSTREAM_PARSER_ORACLE_MISSING` and the non-executable exits unrelabelled, and record that after task 5.6 archives this change the archived directory no longer lives under `openspec/changes/`, so `pnpm check:phase-gate` returns to the expected terminal-state FAIL rather than a scope-drift regression. Verify: numbers quoted in the ledger equal the section 5 command outputs.
- [ ] 4.4 Record the engine mitigation in `docs/source-map.md` next to the existing babashka/Maven mitigations: what changed, why Edge keeps the comparison honest (Chromium family), the override path, and an explicit statement that closing the engine gate creates no parity evidence. Verify: delivered artifact reviewed in the POST report checklist (spec scenario "Upstream surface cannot be executed on the host").

## 5. Parity boundary, full verification and gates

- [ ] 5.1 Confirm the parity boundary is untouched: `pnpm test:parity` still reports exactly one failure, Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`, and no test double flips to compatible.
- [ ] 5.2 Run full repository verification with no new failures beyond the recorded parser-oracle blocker. Verify: `pnpm verify`.
- [ ] 5.3 Validate every OpenSpec item. Verify: `pnpm exec openspec validate --all --strict`.
- [ ] 5.4 Run OpenSpec Verify for this change, set `PHASE_STATUS: VERIFICATION` in `docs/phase-control/CURRENT_PHASE.md`, and refresh only the `docs/phase-control/CURRENT_PHASE.md` SHA-256 entry in the existing gate reports (no review conclusion, precondition or `gateStatus` may be edited). Verify: `pnpm check:phase-gate` reports `GATE_STATUS: PASS`.
- [ ] 5.5 Obtain the fresh read-only POST review and write `evidence/post-implementation-gate.json` with executed commands, statuses, `parity`, postconditions and archive eligibility. Verify: `pnpm phase:post` reports `GATE_STATUS: PASS`.
- [ ] 5.6 Archive the change so both delta specs sync into the `repository-harness` and `compatibility-oracle` main specs. The move relocates the change directory outside the frozen scope union; that is the accepted Phase 13/14 precedent, it is expected to make `check:phase-gate` report the terminal-state FAIL covered by task 4.3, and it must not be repaired by widening the scope lists. Verify: `pnpm exec openspec archive qualify-release-scope-evidence --yes` followed by `pnpm exec openspec validate --all --strict`.

## Explicitly out of scope (do not "fix" here)

- `UPSTREAM_PARSER_ORACLE_MISSING` and `openspec/changes/restore-parser-oracle/**` — the parser oracle stays
  blocked on the Maven/PKIX condition and stays a non-active planning handoff.
- The recorded non-executable roadmap exits (Phases 08, 10–14) — they stay open exit gates, never relabelled
  as deviations or as compatibility.
- Any product runtime, graph, worker, editor, plugin, sync or remote-API code.
