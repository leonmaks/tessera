# Tasks

Ordering note (per `docs/PHASE-QUALITY-GATES.md` and AGENTS.md): BDD → failing TDD/property test → root
cause pinned by executed evidence → production edit → neighbouring suites → parity boundary → full
verification → fresh PRE-gated implementation already booked at section 0 and POST review before archive.
No assertion, fixture, tolerance, seed, baseline or gate report may be weakened or relabelled to obtain
green; if evidence contradicts design D2/D3 (notably if the producer turns out to be outliner or
graph-worker code), that is a STOP requiring a design amendment and a fresh PRE, not a silent widening.

Count provenance: the numbers quoted below were re-measured live on `901be5f` during planning
(`tests/unit/editor-keymap.test.ts` 6 passed; the interior-`Delete` repro persisted
`"Hello world\nagain\n"` then `"Hello \norld\nagain\n"` through `/local/editor` on engine msedge
150.0.4078.83). Every other count must be re-measured during execution, never quoted from the ledger.

Evidence file convention: append transcripts to
`openspec/changes/fix-interior-edit-linebreak/evidence/implementation-run-2026-10-08.md` (create on
first use) — red transcripts stay even after green.

## 0. Control handoff and PRE (before any product edit)

- [x] 0.1 Hand the control record over: in `docs/phase-control/CURRENT_PHASE.md` set
      `ACTIVE_CHANGE: fix-interior-edit-linebreak`, `PHASE_STATUS: PLANNING`,
      `BASE_COMMIT: <HEAD at handoff>`, `IMPLEMENTATION_SCOPE` = `packages/domain/**`,
      `packages/editor-ui/**`, `apps/web/src/main.tsx`, `tests/**`; `PROCESS_CONTROL_SCOPE` additionally
      lists `docs/VERIFICATION-LEDGER.md`, `docs/COMPATIBILITY-MATRIX.md`,
      `openspec/changes/fix-interior-edit-linebreak/**`, this change's future archive directory (the
      archive tool stamps the actual date — align the listed path by the operator-approved planned
      repair precedent of `2026-10-08-qualify-release-scope-evidence`) and `openspec/specs/editor-ui/**`
      for the archive sync only. `restore-parser-oracle` stays the non-active planning handoff it is.
      Verify: `pnpm check:phase-gate` reports no control-field or scope finding beyond what the PRE
      booking expects, and `pnpm exec openspec validate --all --strict` stays valid.
- [x] 0.2 Obtain the fresh read-only PRE review whose reviewer honestly self-attests its class verbatim
      (tier >= REVIEW_MODEL DeepSeek tier 3; an ineligible pass is discarded and re-run, never
      re-labelled), write `evidence/pre-implementation-gate.json` fingerprinting the frozen planning set
      (proposal/design/tasks/spec delta + CURRENT_PHASE.md) and this change's scope union against
      `BASE_COMMIT`, then move to `PHASE_STATUS: IMPLEMENTATION` refreshing only that fingerprint entry.
      Verify: `node scripts/phase-quality-gate.mjs --pre` reports `GATE_STATUS: PASS` while the record is
      still PLANNING (the PRE gate validates the report against PHASE_STATUS=PLANNING), then after the
      status flip `node scripts/phase-quality-gate.mjs --audit` reports `GATE_STATUS: PASS` and the
      worktree diff against `BASE_COMMIT` stays inside the frozen scope union.

## 1. Red baseline: BDD and failing tests before any production edit

- [x] 1.1 Add two scenarios to `tests/bdd/features/editor.feature` (@editor-ui): "Interior Delete removes
      exactly one character" and "Recommit without edits preserves block content", observing the SHIPPED
      surface — drive them through a new step in `tests/bdd/steps/editor.steps.ts` modeled on
      `tests/bdd/steps/electron-desktop.steps.ts` (spawn `pnpm test:e2e tests/e2e/interior-edit.spec.ts`,
      assert exit code AND a `Running 1 test` line AND a preserved unique title substring
      `interior-edit:` so a renamed/unexecuted test cannot turn BDD green while running nothing). This
      is expected RED because 1.2 is red; do not implement the product fix to satisfy it early.
      Verify: `pnpm test:bdd` shows exactly these scenarios failing for the recorded reason.
- [x] 1.2 Add the permanent shipped-surface Playwright spec `tests/e2e/interior-edit.spec.ts` with title
      prefix `interior-edit:` implementing BOTH delta scenarios end-to-end on `/`: create page, add
      block, click-to-activate (assert mounted TipTap surface focused), type `Hello world`, `Enter`,
      `again`, commit; read persisted content via `POST /local/editor` parsed with `editorReplySchema`;
      reopen via Control+Home + 6×ArrowRight with caret proven by polling `document.getSelection()`
      (offsets 0 then 6), unmodified `Delete`, commit; THEN the persisted content equals the byte-exact
      clean shape (`Hello orld` line + `again` line — final exact string pinned in a GREEN run against
      the fixed build, red transcript records the degraded value). Plus the Backspace-at-offset-7 and
      insertion variants and the recommit-without-edit byte-equality round-trip case.
      Verify: `pnpm test:e2e tests/e2e/interior-edit.spec.ts` fails NOW with the degradation visible in
      the recorded transcript (expected red), passes after section 2.
- [x] 1.3 Add failing domain tests under `tests/unit/rich-document-roundtrip.test.ts`: D2 invariant
      `plainTextToDocument(documentToPlainText(doc))` deep-equals `doc` for plain-text-only documents
      (paragraph/hardBreak shapes) — the asymmetric pair (`rich-document.ts:131/:366`) makes part of this
      RED pre-fix. Verify: `corepack pnpm exec vitest run tests/unit/rich-document-roundtrip.test.ts`
      shows the expected reds recorded in the evidence file.
- [x] 1.4 Add fast-check property files under `tests/property/` asserting: (a) round-trip idempotence of
      plainTextToDocument∘documentToPlainText over generated plain-text-only documents; (b) for every
      generated document and every caret strictly inside a non-empty line (excluding the two positions
      adjacent to a `\n` separator, where deleting the separator legitimately changes the line count),
      a one-character deletion changes the derived content by exactly that character (length minus one,
      one character different at the caret, line count unchanged).
      Verify: `pnpm test:property` fails red pre-fix with shrunk counterexamples recorded.

## 2. Root cause pinned, then the minimal production fix

- [x] 2.1 Run the D1 instrumented reproduction (throwaway outside `tests/**`) capturing per step: which
      seeding branch ran (`block.document` present vs `plainTextToDocument` fallback at
      `apps/web/src/main.tsx:215`), `editor.getJSON()` at commit, and snapshot `document`+`content`
      before/after each commit; append the discrimination transcript and name the violating layer
      (client keymap/seeding vs canonical-shape drift). If it names `packages/outliner` or
      `packages/graph-worker`: STOP, record the finding, seek design amendment + fresh PRE before any
      edit there. Verify: transcript in the evidence file names one layer with its captured JSON values.
- [x] 2.2 Implement the fix inside the D3 boundary (`packages/editor-ui` keymap/wiring; pure helpers in
      `packages/domain`; seeding glue in `apps/web/src/main.tsx` only if implicated): intra-block lines
      canonically `hardBreak`s in one paragraph, Enter normalized accordingly, Shift+Enter left
      observationally equivalent (design Open Question resolved at fixture time); no protocol change;
      one `block.content.set` per commit retained. Verify: `pnpm typecheck` and `pnpm check:boundaries`
      pass.
- [x] 2.3 Turn sections 1.2–1.4 green without editing their assertions; expected byte-exact strings
      pinned from the executed green output. D4 pinning (red baseline transcripts stay in the evidence
      file; values corrected, not weakened): Delete/Backspace → persisted `Hello orld\nagain`; Insert at
      offset 6 → `Hello ,world\nagain`; first commit → `Hello world\nagain`; recommit preserves content
      byte-for-byte; block `innerText` uses `\n`. Verify: `corepack pnpm exec vitest run
      tests/unit/rich-document-roundtrip.test.ts && pnpm test:property && pnpm test:e2e
      tests/e2e/interior-edit.spec.ts` all pass.

## 3. Neighbouring suites and driver tightening

- [x] 3.1 Tighten `tests/desktop/cross-shell.spec.ts`: replace the degradation-tolerant interior-edit
      assertions (`toContain('orld')` / `not.toContain('world')`) with byte-exact equality on the pinned
      clean content for both shells; keep all six compared intents untouched.
      Verify: `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` — zero failures.
- [x] 3.2 Full e2e suite stays green (the pre-existing Control+Home/Delete case in
      `tests/e2e/working-editor.spec.ts` included). Verify: `pnpm test:e2e` zero failures.
- [x] 3.3 Full unit and property suites green with the new files; the only allowed remaining failure
      anywhere stays the recorded `UPSTREAM_PARSER_ORACLE_MISSING`. Verify: `pnpm test` (single failure =
      that blocker) and `pnpm test:property` zero failures.
- [x] 3.4 Close the BDD gate from 1.1. Verify: `pnpm test:bdd` zero failures with the desktop and
      interior-edit acceptances actually executed (`Running 1 test` lines in evidence).

## 4. Evidence and documentation closure

- [x] 4.1 Close `TESSERA-INTERIOR-EDIT-LINEBREAK` in `docs/VERIFICATION-LEDGER.md`: move it from the
      open-findings table to the repaired record naming the fix commits and executed commands/counts
      (re-measured, never quoted from this tasks file), state explicitly that previously-persisted
      degraded content is deliberately NOT rewritten and why; leave `TESSERA-RICH-BLOCK-KEYBOARD` and
      `TESSERA-LOCAL-COLLAPSE` untouched. Verify: `pnpm check:specs` OK and the ledger's quoted numbers
      equal the section 3/5 transcripts.
- [x] 4.2 Confirm no overstatement anywhere: L5 row in `docs/COMPATIBILITY-MATRIX.md` still reads
      `compatible: false` / `evidence: test-double` naming both deviations; this fix creates no parity
      evidence. Verify: the matrix lines reviewed against the executed parity output of 5.1.

## 5. Parity boundary, full verification, gates and archive

- [x] 5.1 Parity boundary untouched. Verify: `pnpm test:parity` reports exactly one failure, Phase 03
      `UPSTREAM_PARSER_ORACLE_MISSING`, no test double flipped to compatible.
- [x] 5.2 Full verification adds no new failure beyond that blocker. Verify: `pnpm verify`.
- [x] 5.3 Validate every OpenSpec item. Verify: `pnpm exec openspec validate --all --strict`.
- [x] 5.4 Run OpenSpec Verify for this change, set `PHASE_STATUS: VERIFICATION`, refresh only the
      `docs/phase-control/CURRENT_PHASE.md` SHA-256 entries in the existing gate reports (never a
      conclusion, precondition or `gateStatus`). Verify: `pnpm check:phase-gate` reports
      `GATE_STATUS: PASS`.
- [x] 5.5 Obtain the fresh read-only POST review (honest verbatim self-attestation, tier >=
      REVIEW_MODEL; ineligible passes are discarded, never re-worded) and write
      `evidence/post-implementation-gate.json` with executed commands, statuses, `parity`,
      preconditions, postconditions and archive eligibility. Verify: `pnpm phase:post` reports
      `GATE_STATUS: PASS`.
- [x] 5.6 Archive so the MODIFIED `Local editor persists actual text and structure` requirement (with
      both new scenarios) syncs into `openspec/specs/editor-ui/spec.md`; after sync re-read that file
      and confirm the new scenarios are present and the `Keyboard editing` scenario is intact verbatim.
      `check:phase-gate` afterwards reports only the terminal-state finding that `ACTIVE_CHANGE` names an
      archived change, unrepaired per the established terminal-state rule. Verify:
      `pnpm exec openspec archive fix-interior-edit-linebreak --yes` followed by
      `pnpm exec openspec validate --all --strict`.

## Explicitly out of scope (do not "fix" here)

- `UPSTREAM_PARSER_ORACLE_MISSING` / `restore-parser-oracle` — unchanged environment-blocked handoff.
- The `TESSERA-RICH-BLOCK-KEYBOARD` and `TESSERA-LOCAL-COLLAPSE` deviations — contract unchanged.
- Rewriting already-persisted degraded block content (decision in proposal/design, stated not applied).
- Phases 08 / 10–14 non-executable exits — they stay open gates, never relabelled.
- `packages/outliner` and `packages/graph-worker` transaction code — STOP + design amendment territory
  per D1/D3 if ever implicated.
