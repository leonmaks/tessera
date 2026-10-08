# Implementation run — add-journal-date-display-format (2026-10-09)

Carrier: phase 04 (`journals-and-queries`), CARRY_FROM=833ecf2^..HEAD (merge-base 4973ea1),
BASE_COMMIT=50e729d65ed93483baada926ec8b5ab0ba93237b. PRE gate booked PASS with empty mustFix
(`evidence/pre-implementation-gate.json`). Operator product decision recorded in
`docs/phase-control/CURRENT_PHASE.md` handoff note: canonical ISO is internal truth; display format is a
persisted setting; day titles are auto-generated and never editable; operator authorized deleting legacy
localized-title day pages from his live graph (separate cleanup track, out of carrier scope).

Model policy: IMPLEMENTATION DeepSeek-V4-Flash-0731-262k (operator class assignment), TEST_FIX /
REVIEW Qwen3.8-Flash-Next-262k (tier-2 honest floor). No automation-model rule exists in
`scripts/phase-quality-gate.mjs` for phase 04 (the AGENTS.md «no automation models for phase 04» sentence
is stale documentation; recorded as evidence, not as a gate input).

## §1 Red baseline (tasks 1.1–1.4)

### Fixture construction chronology (registering two red-phase findings)

1. The legacy-storage fixture rewrites a stored day title directly through the storage adapter
   (`createGraphDatabase(...).transact`). First attempt used `source: 'test'` → rejected by
   `packages/domain/src/transactions.ts` (source whitelist `editor|plugin|sync|cli|import|system`);
   switched to `editor`. Registered: storage-level GIVEN fixtures name their source explicitly and use
   whitelisted sources only.
2. First rewrite used `fact.set :outliner/content`, which silently did NOT change the projected page
   content: the attribute is multi-valued and the outliner load takes the FIRST (oldest) string, while
   `outliner.renamePage` itself commits via `fact.replace`. Fixture switched to `kind: 'fact.replace'`
   — same kind the production rename commits. Registered so no later author reintroduces `fact.set`
   for title fixtures.

### 1.1 BDD red — `pnpm test:bdd --tags=@journal`

Baseline before editing was **2 scenarios** (2 passed). After rewriting the feature to 4 scenarios:

```text
4 scenarios (3 failed, 1 passed)
30 steps (23 passed, 4 skipped, 3 failed)
```

Failure reasons (all correct-reason reds):

- «Journal day titles are stored canonically and discoverable by canonical date» —
  `that day page's stored title is "2026-09-14"` → received `"14 Sep 2026"` (the display value being
  persisted, which is exactly the defect this change removes); snapshot journal-day marker step skipped.
- «A legacy localized day title is repaired into canonical ISO on reopen» —
  received `"8 октября 2026 г."` vs expected `"2026-09-14"` (no repair exists).
- «Renaming a journal day is rejected with an explanation» — the rename command RESOLVED instead of
  rejecting (worker guard missing); rejection-explanation step skipped.
- Passing legitimately: «Opening an existing journal day focuses the same page without another page» —
  identity-by-`:journal/date` already holds; kept green on purpose (protection scenario per tasks 1.1).

Provenance note (planning-time, from the PRE review): the live graph at planning time contained no real
legacy-title pages, and static BDD evidence carried the ISO-title count 12; the @journal live run at
carrier start showed 2 scenarios. Recorded so the ledger row for TESSERA-JOURNAL-ISO-TITLE does not
overstate legacy exposure.

### 1.2 Unit red — `pnpm test tests/unit/journal-runtime.test.ts` (new file)

```text
Test Files  1 failed (1)
     Tests  4 failed | 1 passed (5)
```

- retired `display` payload: command RESOLVED with page content `"14 Sep"` instead of rejecting
  (strictObject currently permits the field) — red correct.
- snapshot `journalDate` marker: `undefined` vs `"2026-09-14"` — red correct.
- `page.rename` on a day page RESOLVED to `"Переименованный день"` — red correct (guard missing).
- legacy repair: revision stayed `2` (expected `3`), content stayed `"8 октября 2026 г."` — red correct.
- **Green at red phase, by design**: the duplicate-guard scenario (canonical name taken by another page
  → repair skipped, identity and revision untouched) passes because identity resolution already avoids
  duplicates. It is kept as the anti-over-repair guard, not a weakened pin.
- Pinned accepted behavior inside the repair test: undoing the repairing open restores the localized
  title (repair shares the open's operationId). Accepted per PRE nonCritical #7 and pinned explicitly —
  identity keeps resolving by `:journal/date`, so the old title cannot duplicate the day.

### 1.3 Contract tests red — `pnpm test tests/unit/journal-date-format.test.ts tests/unit/settings-zoom.test.ts tests/property/session-zoom-invariants.test.ts`

`tests/unit/journal-date-format.test.ts` (new) and both amended files fail identically:

```text
Error: Cannot find module '../../apps/web/src/journal-date-format.js' ...
Test Files  1 failed (1)   Tests  no tests
```

This is the intended red-on-module-resolution form (tasks preamble: red must mean «behavior does not
exist», never a softened assertion). An implementation draft of `apps/web/src/journal-date-format.ts`
was briefly created before the reds existed and was DELETED to restore honest red-first order; the
working tree carries no production code from it.

Amended contract registrations (recorded because they REVERSE previous pins — registered contract
change, not softening):

- `tests/unit/settings-zoom.test.ts`: `decodeSettings` now pins version-2 acceptance (previously
  rejected v2), v1→normalized-v2 migration with default format, unknown/invalid `journalDateFormat` →
  default (pinned lenient decode choice), encode↔decode round trip preserving the format. Every zoom
  clamp/rejection/grid pin survives unchanged in v2 shape. `SETTINGS_KEY` stays `tessera.settings.v1`.
- `tests/property/session-zoom-invariants.test.ts`: new describe «settings codec v2 invariants» —
  decode yields null or fully normalized v2 with a registry-member format; valid v2 round-trips through
  stored JSON text; format defaults exactly when unnamed/unknown. Existing zoom/session properties
  untouched.

### 1.4 E2E red — `pnpm build:desktop && pnpm test:e2e tests/e2e/journal.spec.ts` (rewritten, 5 tests)

```text
5 failed
  1) journal Today opens a read-only canonical day that stays editable below the title
  2) opening the calendar day twice is idempotent and does not duplicate the page
  3) the display format restyles the open day instantly, persists, and never touches the graph
  4) renaming a journal day over the editor endpoint is rejected and the canonical title survives
  5) calendar navigates between days creating distinct read-only canonical pages
     Error: expect(locator).toHaveText(expected) failed   (each, first failing assertion)
```

Each fails at its first assertion because `[data-journal-date]` (the pinned read-only day-title element)
does not exist yet — correct-reason red. The old textbox-based expectations were removed, including the
retitled-page test, replaced by the endpoint-rejection test (HTTP 400 + `/журнал/i` explanation +
revision unchanged + canonical content survives), matching the error mapping in
`scripts/editor-host.ts` (`answer(400, { error })`).

Pinned UI selectors for §2.4: read-only title element carries `data-journal-date="<iso>"`; the format
control is `getByLabel('Формат дат журнала')` with option values equal to the preset registry keys;
day pages must NOT render `getByRole('textbox', {name:'Название страницы', exact:true})`.

## §2 Implementation green (tasks 2.1–2.5)

Production edits: `packages/domain/src/editor-protocol.ts` (display removed from journal.open;
`journalDate` optional ISO on snapshot page entries), `packages/graph-worker/src/editor-runtime.ts`
(create title = `command.date`; snapshot joins `:journal/date`; day-guard in `page.rename`; lazy
repair via `outliner.renamePage` with case-insensitive duplicate skip), `apps/web/src/journal-date-format.ts`
(new pure module per red pins), `apps/web/src/settings.ts` (codec v2, total normalization to
`{ version: 2, zoom, journalDateFormat }`), `apps/web/src/main.tsx` (read-only `<h1 class="page-title
page-title--static" data-journal-date>` for day pages; format select in the journal panel; single v2
settings writer shared by zoom and format; presentation breadth: header + nav page-link + breadcrumb +
document.title use the derived form; close-flush never reads a rename intent from a day page),
`apps/web/src/style.css` (`.journal-format`, `.page-title--static`).

### Load-bearing discovery: graph-db `scan` projects EVERY entity

`db.scan([':journal/date'])` returns a projection for every entity in the graph — the pattern selects
which attributes to project, it does NOT filter by presence (packages/graph-db/src/index.ts:73-78).
The first rename-guard draft (`journaled.some(e => e.uuid === command.uuid)`) therefore rejected
renaming ORDINARY pages and turned two previously-green tests red (`editor-runtime.test.ts` rename
test, `journal-runtime.test.ts` ordinary-rename leg) with «Заголовок дня журнала формируется
автоматически». Root-caused to scan semantics (not patched blindly), guard tightened to require a
string value at `attributes[':journal/date'][0]`; snapshot enrichment already uses the same value
check. `journalPageForDate` was always safe because it filters with `.includes(date)`. Registered so
no future consumer treats scan-pattern as a filter.

### Red-phase test rewriting note (task 2.2 companion, PRE nonCritical #2)

`tests/unit/editor-runtime.test.ts` legacy journal test retargeted to the new contract (no display
payload; content pins `'2026-09-14'`; plus a strengthened pin that reopening a canonical day is a
pure focus with revision unchanged). File-level incident: this tracked file carries CRLF endings and
its literal day-display value used slashes (`'2026/09/14'`) where terminal rendering displayed
hyphens — an anchor-based edit failed until byte-dumped; fixed via an EOL-preserving script in gitignored
`.tmp/` (removed after use). No production bytes were affected.

### Green transcripts

```text
pnpm typecheck                                         → TYPECHECK CLEAN
pnpm test tests/unit/editor-authority.test.ts          → 3 passed (note: does NOT cover the protocol change — see PRE nonCritical #3; journal-runtime 1.2(a)/(b) are the real verifiers)
pnpm test tests/unit/journal-runtime.test.ts tests/unit/journals.test.ts tests/unit/editor-runtime.test.ts tests/unit/semantic-services.test.ts
                                                       → Test Files 4 passed | Tests 16 passed
pnpm test tests/unit/journal-date-format.test.ts tests/unit/settings-zoom.test.ts → Tests 24 passed
pnpm test tests/unit/settings-zoom.test.ts             → Tests 19 passed
pnpm test:property                                     → Test Files 16 passed | Tests 32 passed
pnpm test:bdd --tags=@journal                          → 4 scenarios (4 passed) / 30 steps
pnpm build:desktop && pnpm test:e2e tests/e2e/journal.spec.ts → 5 passed (after two test-only fixes below)
```

Test-only fixes during §2 green (no assertion weakened; both recorded):

1. `calendar navigates…` initial failure was MY assertion bug — compared page uuids against ISO date
   strings. Replaced with length/Set-size/content-per-date assertions.
2. Reading `[data-journal-date]` right after clicking a calendar day raced the async journal.open
   (the previous day element still matched the ISO regex; a stale `2026-10-01` was read as "second"
   day). Fixed with `expect.poll(...getAttribute('data-journal-date'))` waits (openToday helper + the
   next-month step). The first version of fix 2 still failed once because the graph is shared between
   files and session restore can land an arbitrary day first — poll-by-exact-ISO resolves it.

## §3 Neighbor suites and full runs

```text
pnpm test tests/unit/desktop-cli-runtime.test.ts tests/unit/session-codec.test.ts tests/unit/rich-roundtrip.test.ts tests/unit/editor-keymap.test.ts
                                                       → Test Files 4 passed | Tests 33 passed
   (task 3.1 note per PRE nonCritical #3: desktop-cli-runtime.test.ts contains no journal.open
    payload construction — it cannot verify the display removal; journal-runtime 1.2(a) does.)
pnpm test            → Test Files 1 failed | 101 passed | Tests 1 failed | 363 passed
   The single failure is tests/parity/parser-references.test.ts with exactly
   `Error: UPSTREAM_PARSER_ORACLE_MISSING` — the only permitted red, reason verified verbatim.
pnpm test:e2e        → first run: 1 failed (zoom.spec.ts version pin) / 32 passed / 1 skipped;
                       after the registered v2-pin amendment described below: 33 passed / 1 skipped
pnpm test:bdd        → 115 scenarios (115 passed) / 420 steps (420 passed)
   Count provenance: carrier baseline was 113 scenarios; the @journal feature rewrite takes
   2 → 4 scenarios (net +2). The static '14 steps' planning note (PRE nonCritical #1) is superseded
   by measured transcripts: @journal now prints 4 scenarios / 30 steps.
pnpm build:desktop && pnpm package:desktop && pnpm test:desktop → packaged win32-x64 (electron 44.4.0),
   tests/desktop: 16 passed — includes the cross-shell byte-exact snapshot/export comparison after
   the renderer change. No regressions.
```

The one e2e regression found by the full suite was itself a contract pin this change intentionally
reverses: `tests/e2e/zoom.spec.ts:72` asserted the settings store carries `version === 1`. With codec
v2 as the only writer shape the store correctly reads `version: 2`; the pin was retargeted to 2 with
the zoom value/grid/reload assertions untouched (registered amendment, matching the settings-zoom
unit retargeting in §1.3), and `pnpm test:e2e tests/e2e/zoom.spec.ts` re-ran green (2 passed). Full
suite re-run green afterwards.

Pre-existing skip (NOT introduced here, unrelated): `@phase-07 backlink panel is derived from the
worker semantic projection` — `test.fixme` in tests/e2e/editor.spec.ts:49 with a TODO about wiki-link
rendering; present in every full run before and during this change.

## Decisions registered for §2 (from PRE non-criticals and §1 findings)

1. Presentation breadth: beyond the day header, the nav page link, breadcrumb, window title and search
   results also carry `page.content`. The delta wording («re-style across all history without mutating
   the graph», «offers no editing surface») concerns the header; the operator framing is «формат = вид».
   Decision for §2.4: apply `formatJournalDate` to the header, nav link, breadcrumb and document.title
   (all presentation surfaces derived from a journaled page), leaving search results on stored content.
   Registered here so the requirement interpretation is auditable.
2. The settings writer in `main.tsx` (`encodeSettings({version:1, zoom})`) MUST be updated to write the
   full v2 store in §2.4, otherwise a live session would rewrite users back to v1 shape on every save.
3. `tests/unit/editor-authority.test.ts` builds its journal.open payload from `{...command}`, so removing
   `display` needs no edit there; the §2.1 protocol-shape verifier lives in
   `tests/unit/journal-runtime.test.ts` (task 3.1 note per PRE nonCritical #3).
4. `tests/unit/editor-runtime.test.ts` lines ~91–105 pin the legacy display-payload behavior
   («14 Sep…» titles) and MUST be rewritten as part of §2.2, not deleted (PRE nonCritical #2).
5. Search surface: `.page-link` click-to-open resolves by uuid, so formatted presentation never affects
   navigation identity anywhere in the shell.

## §5 Parity boundary and verify chain (tasks 5.1–5.2), fresh transcripts at HEAD 369ec85

`pnpm test:parity` (verbatim extract):

```
 ❯ tests/parity/parser-references.test.ts (1 test | 1 failed) 25ms
AssertionError: promise rejected "Error: UPSTREAM_PARSER_ORACLE_MISSING" instead of resolving
Caused by: Error: UPSTREAM_PARSER_ORACLE_MISSING
 Test Files  1 failed | 16 passed (17)
      Tests  1 failed | 35 passed (36)
```

The single red is the permitted `UPSTREAM_PARSER_ORACLE_MISSING`; no test double was relabelled.

`pnpm verify` final run at HEAD 369ec85 (chain `check:boundaries && check:specs && check:phase-gate &&
typecheck && test`): boundaries, specs and the phase-gate audit step all clean (`GATE_STATUS: PASS`),
`tsc --noEmit` clean, unit stage `Test Files 1 failed | 101 passed (102)`, `Tests 1 failed | 363 passed
(364)` with the ONLY failing test `tests/parity/parser-references.test.ts` (`UPSTREAM_PARSER_ORACLE_MISSING`)
— exit code 1 is caused exclusively by that sanctioned red (transcript `.tmp/verify-final.log`).

Load-induced flake registered during the FIRST verify attempt of this booking pass:
`tests/unit/phase-quality-gate.test.ts > passes the locked handoff audit and reports the implementation lock`
failed after a 104 s duration with `Command failed: git … commit -q -m fixture baseline` (git-fixture
operations starved under parallel load on this host). Root cause investigation before any edit: isolated
re-run of the whole file → 16 passed (the same test took 5.7 s), and an immediate full `pnpm test` re-run
showed only the oracle red (363/1); the file is not touched anywhere in `50e729d..HEAD` (POST scope-audit
commit inventory). Registered as an environment flake — no assertion was changed.

### §5.5 Pre-booking packaged-desktop observation (registered, no action in this change)

While the fresh read-only POST review was running, two consecutive SELECTIVE packaged runs
(`pnpm test:desktop -- cross-shell`, default prunable-shape filter) ended exit 1 with the identical
signature: `mainWindow.reload()` in `tests/desktop/cross-shell.spec.ts` timed out waiting for
`.editor-shell`. A single SERIAL run of exactly both selected spec paths under the same prunable shape
returned `[1-2/2]` 2 passed, exit 0, and a fresh FULL `pnpm test:desktop` (the whole Electron project)
reported 16 passed / 16, exit 0 (`[1/16]…[16/16]`). No tracked file changed throughout (the probe applied
its restore logic over an empty diff). An Electron instance launched from `dist/desktop/main.mjs` against
the operator's real `%APPDATA%\Tessera` profile was running concurrently on this host; the reload timeout
is confined to the packaged-launch path this change does not touch (`dist/desktop` wiring, unchanged in
scope). Registered as an environment/timing observation on pre-existing infrastructure, NOT as a carrier
regression; no selector or assertion was relaxed.
