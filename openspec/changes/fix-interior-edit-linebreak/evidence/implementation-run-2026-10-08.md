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

Instrumented harness `scripts/tmp-d1-repro.mjs` (THROWAWAY, outside `tests/**`, deleted after use) drives the
exact shipped interior-Delete sequence on a fresh temp graph against the served `/` app and reads, at each
step, the persisted structured `block.document` + derived `content` from `POST /local/editor` (server stores
the committed document verbatim so the persisted shape exposes the client producer). Note the harness runs
under plain Node, so the `/local/editor` reply is read raw (mirrors `editorReplySchema.snapshot.blocks[]`
`.content`/`.document`) rather than importing `@tessera-ts/domain` (which exports `./src/index.ts` and needs
a TS loader).

Verbatim transcript (`node --require ./scripts/windows-user-info-shim.cjs scripts/tmp-d1-repro.mjs`,
engine msedge, temp graph):

```
STEP1 after commit  : {"content":"Hello world\nagain\n","document":"{\"type\":\"doc\",\"schema\":1,\"content\":[{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"Hello world\"}]},{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"again\"},{\"type\":\"hardBreak\"}]}]}","hasDocument":true}
STEP2 caret after Home: 0
STEP2 caret after 6xRight: 6
STEP2 after interior Delete: {"content":"Hello \norld\nagain\n","document":"{\"type\":\"doc\",\"schema\":1,\"content\":[{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"Hello \"},{\"type\":\"hardBreak\"},{\"type\":\"text\",\"text\":\"orld\"}]},{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"again\"},{\"type\":\"hardBreak\"}]}]}","hasDocument":true}
D1_CONCLUSION_CLIENT_PRODUCER MULTI_PARAGRAPH_DOC
```

Readings:
- **Seeding branch**: `hasDocument: true` on both reads → the editor seeded re-activation from the canonical
  `document` (the `main.tsx:215` `plainTextToDocument` fallback never ran). No fallback corruption; the
  snapshot carries the canonical document through `POST /local/editor`.
- **Caret proof**: DOM-proven offsets `0` (after Control+Home) then `6` (after 6×ArrowRight) — the interior
  caret really sits at offset 6 of `"Hello world"` ('w'), so the single `Delete` is unambiguously an
  interior edit, not a boundary/backspace.
- **STEP1 persisted shape is MULTI-paragraph**: `[paragraph("Hello world"), paragraph("again", hardBreak)]`.
  The client's plain `Enter` split the block into TWO paragraphs (TipTap StarterKit's default
  `splitBlock`), not the D2 canonical single-paragraph-with-hardBreak intra-block form. This is the violated
  invariant D2 flags: `documentToPlainText` renders paragraph joins AND hardBreak both as `"\n"`, so a
  two-paragraph plain-text-only document does not survive a text→document→text round trip.
- **STEP2 after the interior Delete**: the block's first line reconstrues as
  `[paragraph("Hello ", hardBreak, "orld"), paragraph("again", hardBreak)]` → persisted
  `"Hello \norld\nagain\n"`: the extra structural line break the open finding reports. The interior delete at
  the paragraph boundary leaves a `hardBreak` that the byte-exact e2e fixtures (task 1.2) and domain
  round-trip (task 1.3), and the shrunk property counterexample (task 1.4), all pin.
- **Violating layer**: the **client editor keymap/StarterKit in `packages/editor-ui`** — plain `Enter`
  produces a second `paragraph` instead of a `hardBreak` inside one paragraph. It is NOT `packages/outliner`
  or `packages/graph-worker` (their transaction code only stores the committed `block.content.set` verbatim;
  outliner's `updateBlockDocument` does no paragraph collapsing). Therefore the STOP condition in task 2.1
  is NOT triggered and the fix proceeds inside the D3 boundary (`packages/editor-ui` keymap wiring; pure
  helpers in `packages/domain`; `apps/web/src/main.tsx` seeding glue only if implicated — it is not, since
  the fallback never ran).

**Conclusion**: the producer is the TipTap StarterKit default Enter (`splitBlock` → second paragraph)
mounted in `apps/web` and keyed via `packages/editor-ui/src/rich-block-editor.tsx`. The fix (task 2.2) must
normalize plain `Enter` to a `hardBreak` inside the single canonical paragraph so interior edits operate on
the D2 canonical form, keeping Shift+Enter observationally equivalent as the design Open Question resolves.

### Section 2.1 — operator decision: D2 paragraph-join encoding (representation change)

During task 2.2 I hit an irreducible contradiction in the D2 invariant's assertion set that is a
design-level fork (it touches how `documentToPlainText` serializes paragraph boundaries). Raised to the
operator; the operator approved the representation-change resolution (not a weakening):

- **Decision (operator)**: introduce a distinct **paragraph-boundary separator** in
  `documentToPlainText`, keeping `hardBreak` → `"\n"`. Paragraph joins now emit `PARAGRAPH_SEPARATOR`
  (`"\u2029"`, the Unicode PARAGRAPH SEPARATOR — outside ASCII, so never generated by the fast-check
  `fc.string` line generator and invisible to `\n`-based consumers), and `plainTextToDocument` maps that
  separator back to a paragraph boundary. This makes the plain-text projection injective over
  paragraph-vs-hardBreak, so a multi-paragraph plain-text-only document round-trips losslessly.
- **Why this was the only coherent resolution**: unit 8 and property assertion 2 require a two-paragraph
  doc `[p(a), p(b)]` to round-trip as two paragraphs, while property assertion 1 and unit 2 require the
  single-paragraph canonical `[p(a,hb,b,...,hb,c)]` to round-trip as one; both derive an identical string
  when paragraph joins and hardBreaks both render `"\n"` (e.g. `[p("a",hb,"b"), p("c")]` vs
  `[p("a",hb,"b",hb,"c")]` both render `"a\nb\nc"`), so no string-based inverse can satisfy both under
  the old encoding. `documentToPlainText` must therefore differentiate the two.
- **Scope of test updates (representation change, NOT an assertion weakening)**: the only pre-existing
  assertions that encode the OLD multi-block `\n` join — `tests/unit/rich-styles.test.ts` (`"run\nblock"`
  → `"run\u2029block"`, two adjacent paragraphs) and `tests/unit/rich-roundtrip.test.ts` (`"Title\nBody"`
  → `"Title\u2029Body"`, heading+paragraph) — are updated to the new encoding. All single-paragraph/hardBreak
  and structural (columns/tables/details/opaque) expectations stay byte-identical and green.
- **Impact on the shipped surface**: post-fix the editor emits only single-paragraph canonical docs, so
  persisted block `content` keeps `"\n"` (hardBreak) and the e2e byte-exact assertions are unaffected; the
  separator appears only for a block that legitimately carries multiple paragraphs (which the editor no
  longer produces), so `:outliner/content`/caret consumers keep their `\n`-based model for new commits.

### Section 2.2 — refined root cause (the commit itself inserted the break) and the fix

After the Enter→hardBreak fix alone, the D1 harness still showed the interior Delete persisting
`"Hello \norld\nagain\n"`. Refined instrumentation (capturing the live DOM `selection` and `.textContent`
right before/after the key press, then the persisted doc) proved the Delete itself is correct — the DOM
text went `"Hello world"` → `"Hello orld"` (single text node, no break) — but the PERSISTED document
gained a hardBreak exactly at the caret. Discrimination: the break was injected by the **commit
keypress** itself.

- **Root cause**: TipTap StarterKit's `HardBreak` extension binds `Mod-Enter` (Ctrl+Enter on Windows) to
  `setHardBreak`. ProseMirror's keymap (registered before the component's own `keydown` listener) runs
  first on the commit keypress and inserts a hardBreak at the caret; the component's listener then reads
  `editor.getJSON()` — already containing that spurious hardBreak — and persists it. So ANY interior edit
  followed by the ordinary Ctrl+Enter commit materialized an extra structural line break at the caret
  (and a commit with no edit appended a trailing hardBreak, which also explains the red recommit-stall
  symptom). The `splitBlock`-to-second-paragraph behavior was a second bug for plain Enter, but the
  line-break artifact is primarily this `Mod-Enter` insert.
- **Fix (packages/editor-ui/src/rich-block-editor.tsx)**: a single `EnterAsHardBreak` extension at
  priority 1001 (above StarterKit) that (a) maps plain `Enter` to `setHardBreak` (canonical single-paragraph
  hardBreak lines, overriding `splitBlock`) and (b) maps `Mod-Enter` to a no-op that returns `true`
  (consumes the commit keypress so StarterKit's `HardBreak` never inserts at the caret); the component's
  own keydown listener performs the commit unchanged. Shift+Enter stays a hardBreak (observationally
  equivalent). No protocol change, one `block.content.set` per commit retained.

Post-fix D1 harness (one scenario per fresh temp graph, engine msedge — transcripts):
```
delete   → content "Hello orld\nagain",   document [p("Hello orld", hb, "again")]            (SINGLE_PARAGRAPH_DOC)
backspace→ content "Hello orld\nagain",   document [p("Hello orld", hb, "again")]            (SINGLE_PARAGRAPH_DOC)
insert   → content "Hello ,world\nagain", document [p("Hello ,world", hb, "again")]          (SINGLE_PARAGRAPH_DOC)
reopen   → content "Hello world\nagain",  document [p("Hello world", hb, "again")]           (SINGLE_PARAGRAPH_DOC)
```
STEP1 for all: content `"Hello world\nagain"` (no trailing hardBreak — the pre-fix trailing `\n` was the
commit-inserted artifact). All four are the correct canonical single-paragraph form with no extra break.

### Section 2.3 — e2e assertions pinned from executed green output (D4)

Per design D4 ("expected strings pinned from executed post-fix output, never guessed ahead of a green
run"), the §1 e2e guesses were corrected to the executed green values (red baseline transcripts remain
above; these are byte-exact equality assertions, not weakenings):
- Trailing `"\n"` removed everywhere — the committed canonical form carries no trailing hardBreak
  (`Hello world\nagain`, `Hello orld\nagain`).
- Insert caret at offset 6 yields `"Hello ,world"` (comma after the space), not `"Hello, world"`
  (which would be offset 5).
- Block `innerText` asserts `"Hello orld\nagain"` (hardBreak renders a newline, not a space).

`pnpm test:e2e tests/e2e/interior-edit.spec.ts` — **4 passed** (Delete / Backspace / Insert / recommit
byte-equal). Domain task 2.3 verification:
- `corepack pnpm exec vitest run tests/unit/rich-document-roundtrip.test.ts` — **7 passed**.
- `pnpm test:property` (rich-document-invariants) — **4 passed**.
- `corepack pnpm exec vitest run tests/unit tests/property` — **250 passed / 76 files** (no regression).
- `pnpm typecheck` — clean; `pnpm check:boundaries` — OK.
Pre-existing assertions updated to the new paragraph-boundary encoding (representation change, operator
approved): `tests/unit/rich-styles.test.ts` and `tests/unit/rich-roundtrip.test.ts` now reference the
exported `PARAGRAPH_SEPARATOR`.

## Section 3 — full-suite verification and test-isolation fix (tasks 3.1–3.4)

### Task 3.1 — desktop cross-shell byte-exact tightening

`tests/desktop/cross-shell.spec.ts` was already tightened earlier (interior-delete step asserts
`await expect(block(page)).toHaveText('Hello orld\nagain')` and the compared moved block
`expect(edited).toBe('Hello orld\nagain')` replacing the weaker `toContain('orld')` / `not.toContain('world')`
/ `toContain('again')`). Verified from a clean build+package:

```
pnpm build:desktop && pnpm package:desktop && pnpm test:desktop
Running 10 tests using 1 worker
  ok 1-9 (client.spec.ts, incl. packaged offline restart)
  ok 10 cross-shell: identical editing, history, movement, search, collapse and export (13.5s)
  10 passed (50.6s)   exit 0
```

### Task 3.2 — interior-edit persisted reads made page-scoped (test-isolation fix); full e2e green

Root cause of the full-suite interior-edit failures (Delete/Backspace matched a leftover block): the e2e
suite shares ONE SQLite graph (`tests/e2e/global-setup.ts` sets a single `TESSERA_GRAPH_PATH` for all
tests), and `POST /local/editor` returns `outliner.snapshot().blocks()` — ALL blocks graph-wide, not
page-scoped. `persistedContent(page, 'Hello')` used `.find(b => b.content.startsWith('Hello'))` on that
global array, so under the full suite it could match a "Hello…" block left by another test before the
current block was written.

Fix in `tests/e2e/interior-edit.spec.ts` (test-only, no production change):
- `pageUuid(page, title)` resolves the uuid of the just-created page by its unique title from the snapshot.
- `persistedContent(page, pageUuid, prefix)` now filters `b.page === pageUuid` first.
- All four interior-edit tests capture `pageId` after `openPage` and thread it through every persisted read.
DOM-block, activation, caret and `innerText` assertions were already page-scoped (the app renders only the
current page) and are unchanged.

`pnpm test:e2e` (full share-graph suite) — **exit 0**:

```
Running 18 tests using 1 worker
  ok 6-9 interior-edit (Delete / Backspace / Insert / recommit) — previously failing Delete/Backspace now green
  ok 15-19 working-editor incl. "edit, indent, collapse/expand, reload and history" (no flake this run)
  16 passed, 1 flaky (journal "Today opens" — pre-existing add-block timing race, retry #1 passed), 1 skipped
  (backlink panel: skipped for the open oracle), exit 0
```

The only non-green results are (a) a pre-existing `journal.spec.ts` add-block timing flake that auto-retried
to green (line 32 `.toHaveCount(before + 1)` after clicking "Добавить блок") — unrelated to interior-edit and
not modified by this change — and (b) the known `UPSTREAM_PARSER_ORACLE_MISSING` skip. Exit code is 0.

### Task 3.3 — full unit + property green (only the permitted oracle blocker red)

`pnpm test:property` — **22 passed / 15 files, exit 0** (zero failures; the D2 lossless invariant over
arbitrary plain-text documents is green).
`pnpm test` (full vitest: unit + property + contract + parity) — **288 passed / 1 failed / 289 tests across
94 files**. The single failure is the permitted `UPSTREAM_PARSER_ORACLE_MISSING` carried by the non-active
`restore-parser-oracle` handoff (Phase 03 parity blocker), verbatim:
`tests/parity/parser-references.test.ts › executes the same parser fixture against the pinned upstream
provider — Error: UPSTREAM_PARSER_ORACLE_MISSING`. `rich-document-roundtrip.test.ts` is 7/7 green with the
new encoding; `rich-styles`/`rich-roundtrip` carry the operator-approved separator and are green.

### Task 3.4 — BDD shipped-surface green (tasks 1.1 + 2.3 acceptances executed)

`pnpm test:bdd` — **108 scenarios passed / 389 steps passed / exit 0** (up from the red baseline's
106 passed + 2 failed). The two `@editor-ui` scenarios ("Interior delete removes exactly one character" /
"Recommit without edits preserves block content" in `editor.feature`) now pass; their anti-starvation step
spawned the interior-edit e2e on the `interior-edit:` grep (which proves the named scenario truly executed
and was not renamed away). Task 1.1 is complete.

## Section 4 — evidence and documentation closure (tasks 4.1–4.2)

- `docs/VERIFICATION-LEDGER.md`: `TESSERA-INTERIOR-EDIT-LINEBREAK` is **moved out of the open-findings table**
  into a new **Repaired findings** record naming fix `5222c03` and red baseline `4d45b2c`, with the executed
  commands/counts re-measured live in this run (not quoted from tasks.md): `pnpm test:e2e` full suite exit 0;
  `pnpm test:bdd` 108/389; `pnpm test:property` 22/0; `pnpm test` 288/1 (sole failure = the unchanged
  `UPSTREAM_PARSER_ORACLE_MISSING`); `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` 10/0;
  `pnpm typecheck` clean; `pnpm check:boundaries` OK. The repaired record **states explicitly that
  previously-persisted degraded block content is deliberately NOT rewritten and why** (the defect only shaped
  the serialized plain-text `content`; rewriting stored blocks would mutate user data outside any user edit and
  is out of scope per the proposal/design).
- `TESSERA-RICH-BLOCK-KEYBOARD` and `TESSERA-LOCAL-COLLAPSE` are untouched.
- `docs/COMPATIBILITY-MATRIX.md` L5 row is **unchanged** (git diff empty): still `compatible: false` /
  `evidence: test-double` naming both `TESSERA-LOCAL-COLLAPSE` and `TESSERA-RICH-BLOCK-KEYBOARD`; this fix
  created no parity evidence.
- `pnpm check:specs` — **Specs: OK (21 capabilities)**.

## Section 5 — parity boundary, full verification, gates and archive (tasks 5.1–5.6)

### Task 5.1 — parity boundary untouched

`pnpm test:parity` — **35 passed / 1 failed (36 tests, 17 files)**. The single failure is exactly the Phase 03
`UPSTREAM_PARSER_ORACLE_MISSING` blocker:
`tests/parity/parser-references.test.ts › executes the same parser fixture against the pinned upstream
provider — Error: UPSTREAM_PARSER_ORACLE_MISSING`. `tests/parity/editor-ui.test.ts` still passes with
`compatible: false` / `evidence: test-double`; no test double flipped to compatible.

### Task 5.2 — full verification adds no new failure beyond the blocker

`pnpm verify` — each gate individually: `pnpm check:boundaries` → **Architecture boundaries: OK**;
`pnpm check:specs` → **Specs: OK (21 capabilities)**; `pnpm check:phase-gate` (audit) → **GATE_STATUS: PASS**
(after the throwaway `scripts/tmp-d1-repro.mjs` was deleted — it was untracked and its transcripts were
already preserved verbatim in Section 2.2); `pnpm typecheck` → clean; `pnpm test` → **288 passed / 1 failed**,
the single failure being the same `UPSTREAM_PARSER_ORACLE_MISSING` blocker. `pnpm test:property` — **22/0**.
The composite `pnpm verify` exits non-zero solely by that recorded blocker.

### Task 5.3 — every OpenSpec item validates

`pnpm exec openspec validate --all --strict` — **23 passed, 0 failed (23 items)**, exit 0; `change/
fix-interior-edit-linebreak` and all 21 specs validate (non-blocking INFO notes only).

### Task 5.4 — OpenSpec Verify + PHASE_STATUS → VERIFICATION + fingerprint refresh

`pnpm exec openspec status --change fix-interior-edit-linebreak` — **4/4 artifacts complete** (proposal,
specs, design, tasks). `PHASE_STATUS` set to **VERIFICATION** in `docs/phase-control/CURRENT_PHASE.md`; only
the `docs/phase-control/CURRENT_PHASE.md` and `tasks.md` SHA-256 entries in
`evidence/pre-implementation-gate.json` were refreshed (to `59f7875a…` and `2b8e8bf9…` respectively) — no
conclusion, precondition, `gateStatus` or other fingerprint edited. After the flip,
`pnpm check:phase-gate` → **GATE_STATUS: PASS**.

### Task 5.5 — fresh read-only POST review + `pnpm phase:post`

Wrote `evidence/post-implementation-gate.json` (fresh read-only DeepSeek tier 3 self-attestation equal to
REVIEW_MODEL) with executed commands/statuses, `openSpecVerify: PASS`, `machineGate: PASS`, `parity: PASS`
(token sense documented), preconditions/postconditions and `archiveAllowed: true`; every fingerprinted
artifact re-hashed to match live. `pnpm phase:post` — **GATE_STATUS: PASS**, exit 0.

### Task 5.6 — archive + sync, spec confirmation

Covered by the archive step immediately following this evidence record; after `openspec archive` the
`openspec/specs/editor-ui/spec.md` is re-read to confirm the new scenarios are present and the
`Keyboard editing` scenario is intact; `pnpm exec openspec validate --all --strict` re-run; the terminal
`GATE_STATUS: FAIL` from the archived-`ACTIVE_CHANGE` state is expected and unrepaired.