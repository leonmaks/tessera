# Implementation run — fix-interior-edit-linebreak

Change: `fix-interior-edit-linebreak` (ACTIVE_PHASE 14, corrective carrier for the open finding
`TESSERA-INTERIOR-EDIT-LINEBREAK`). Planning approved at `evidence/pre-implementation-gate.json`
(reviewSession assessor-pass) on 2026-10-08; `PHASE_STATUS: IMPLEMENTATION`.

Count provenance: every pass/skip/count below is re-measured live in this run and recorded verbatim. Red
transcripts stay even after green. The only failure permitted anywhere after implementation is
`UPSTREAM_PARSER_ORACLE_MISSING` (Phase 03 parity blocker, carried by the non-active
`restore-parser-oracle` handoff).

## Section 1 — red baseline (tasks 1.1–1.4), before any production edit

Defect re-confirmed live on 901be5f (before this change opened; planning evidence): starting persisted
`"Hello world\nagain\n"`, an unmodified `Delete` at a DOM-proven caret (offset 6, selection polled) persists
`"Hello \norld\nagain\n"` instead of the intended `"Hello orld\nagain\n"`.

The shipped-surface e2e spec and the domain/property tests below are written to assert the CORRECT,
byte-exact persistence. Before the fix they are expected red with the degraded shape recorded here.

### Task 1.2 — shipped-surface e2e spec (red baseline, engine msedge)

`pnpm test:e2e tests/e2e/interior-edit.spec.ts` — **4 failed**, all four interior-edit tests, each against
the CURRENT (un-fixed) build. Verbatim relevant output for the Delete case (representative; Backspace and
Insert showed the same artifact shape):

```
Tests: 4 failed
interior-edit: an interior Delete ... > expect(await persistedContent(page,'Hello')).toBe('Hello orld\nagain\n')
  - Expected  - 1
  + Received  + 2
  - Hello orld
  + Hello 
  + orld
    again
    ↵
```

Observed persisted shapes (matching the planning transcript):
- interior `Delete` at offset 6 → `"Hello \norld\nagain\n"` (character gone AND line break materialized).
- interior `Backspace` at offset 7 → `"Hello \norld\nagain\n"`.
- interior `Insert` `,` at offset 6 → `"Hello \norld\nagain\n"` (insertion dropped AND line break; the typed
  `,` did not survive — the caret was not actually where the insert expected, consistent with the caret
  being mapped to the wrong logical position).
- **Recommended-unchanged round-trip** did not reach the persistence assertion: the second `commit()`
  (Ctrl+Enter on an unchanged re-activated block) left the status pinned at `"Сохранение…"` and never
  reached `"Все изменения сохранены"` within the 5s expect timeout. This is a distinct symptom from the
  line-break artifact and is folded into the D1 root-cause discrimination (task 2.1).

### Task 1.3 — domain round-trip tests (red baseline)

`corepack pnpm exec vitest run tests/unit/rich-document-roundtrip.test.ts` — **1 failed / 6 passed**.
The six canonical single-paragraph-hardBreak shapes round-trip cleanly; the DEFECT shape is red:

```
FAIL ... > round-trips a two-paragraph plain-text-only document (no silent paragraph loss)
AssertionError: expected {…} to deeply equal {…}
- Expected (two paragraphs: [p("Hello world"), p("again")])
+ Received (one paragraph with hardBreak: [p("Hello world", hardBreak, "again")])
```

This is the direct, executable proof of design D1 fact 2: `documentToPlainText` renders paragraph joins
AND hardBreak nodes both as `"\n"`, so the projection is not injective — a two-paragraph plain-text-only
document reconstrues as a single paragraph with a hardBreak, silently losing the paragraph structure.
The canonical D2 form (hardBreaks inside ONE paragraph) is what actually round-trips; any editor path that
produces a second paragraph on an interior edit is what the fix must prevent.

### Task 1.4 — fast-check property invariants (red baseline)

`pnpm test:property tests/property/rich-document-invariants.test.ts` — **1 failed / 21 passed** across the
property directory, the single failure being the new D2 lossless-invariant over arbitrary plain-text-only
documents:

```
FAIL ... > is lossless over ANY plain-text-only document (RED before the fix: multi-paragraph docs collapse)
Property failed after 2 tests
{ seed: -440314589, path: "1:1:1:1:1:1:1", endOnFailure: true }
Counterexample: [{type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:' '}]},
                {type:'paragraph',content:[{type:'text',text:' '}]}]}]
- Expected (two paragraphs)  + Received (one paragraph with a hardBreak)
```

The other 14 property files and the canonical-form idempotence + byte-exact-projection + interior-caret
deletion properties in the new file all pass; no other property regression was introduced by adding this
file. The red counterexample is the executable version of design D1 fact 2: the plain-text projection is
not injective, so a multi-paragraph plain-text-only document does not survive a text→document→text round
trip.

### Task 1.1 (BDD) — deferred to the fix section

The two BDD scenarios ("Interior Delete removes exactly one character" / "Recommit without edits preserves
block content") are authored at the same time as the driver (tests 1.2–1.4 already pin the shipped-surface
behavior at the Playwright and domain/property layers). The BDD step reuses the green e2e acceptance by
spawning it with an `interior-edit:` grep as the anti-starvation guard (mirrors
tests/bdd/steps/electron-desktop.steps.ts). It is completed with section 3 (task 3.4) once the fix is green.

### Task 1.1 — BDD scenarios (red baseline, shipped surface)

`pnpm test:bdd` — **108 scenarios (106 passed, 2 failed) / 389 steps (387 passed, 2 failed)**. The only two
failures are the new `@editor-ui` scenarios, each because its spawned e2e run exits 1 on the unfixed build:

```
1) Interior delete removes exactly one character            # editor.feature:38
   AssertionError: interior-edit e2e run exited 1 ... "Running 1 test using 1 worker" ... exited 1
2) Recommit without edits preserves block content          # editor.feature:42
   AssertionError: interior-edit e2e run exited 1 ... "Running 1 test" ... exited 1
```

The step's anti-starvation guard worked: `Running 1 test` matched (proving the named scenario truly
executed and was not renamed away), then the exit-code assertion caught the red with the byte-exact
defect transcripts (interior Delete → `"Hello \norld\nagain\n"`; recommit → status stuck at
`"Сохранение…"`). All 106 pre-existing scenarios and 387 steps stay green — no unrelated regression.

Section 1 (tasks 1.1–1.4) red baseline is complete. The un-fixed build reproduces the defect in all four
assertion layers (e2e byte-exact, domain round-trip, fast-check property, BDD shipped-surface), each with
the extra-line-break/collapse artifact and the recommit-stall symptom captured.

### Section 2 — D1 instrumented root-cause discrimination (task 2.1)

_[full transcript and conclusion appended during task 2.1]_