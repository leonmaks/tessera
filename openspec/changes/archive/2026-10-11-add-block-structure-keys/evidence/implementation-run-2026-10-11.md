# Implementation run — add-block-structure-keys

## Red-first baselines (2026-10-11)

Planning was fully booked before any production edit (proposal, editor-ui delta with three ADDED
requirements and 13 scenarios, design D1–D4, red-first tasks; PRE review round 1 + round 2 — both
VERDICT PASS by fresh read-only reviewers honestly self-attested at Qwen tier 2; `pnpm phase:pre`
returned GATE_STATUS: PASS at PHASE_STATUS=PLANNING over the machine-hashed report).

### Unit contract reds — tests/unit/editor-runtime.test.ts

Command: `pnpm exec vitest run tests/unit/editor-runtime.test.ts`

First measurement of the appended anchor contracts:

```
Tests  1 failed | 18 passed (19)
FAIL  inserts through the anchor placements after, before and first-child
ZodError: unrecognized_keys → Unrecognized key: "anchor"
        at packages/graph-worker/src/editor-runtime.ts:65 editorRequestSchema.parse(raw)
```

(The first attempt additionally surfaced two `ReferenceError: runtime is not defined` defects in the
NEW TESTS themselves — missing destructured bindings, fixed in the tests before the red baseline was
recorded; no production code existed yet at that point.)

The other two appended contracts (`rejects an anchor whose parent disagrees…`, `validates the anchor
shape at the protocol boundary…`) measured green before the feature because the strict schema refused
EVERY anchor payload — they stay meaningful only after implementation, when refusals must come from
the explicit parent-agreement validation instead of blanket schema rejection.

### e2e reds — tests/e2e/block-structure-keys.spec.ts

Command: `pnpm exec playwright test tests/e2e/block-structure-keys.spec.ts --reporter=line` (fresh
Vite server + fresh SQLite graph per global-setup)

```
9 failed / 4 passed (2.1m)
```

Red exactly on the new mechanisms, each failing at its directive assertion on both attempts
(retries included):

- Ctrl+Shift+Down creates the next sibling below and takes focus
- Ctrl+Shift+Down becomes the first nested block above the existing child
- Ctrl+Shift+Up creates the block above and takes focus
- a collapsed parent is expanded so the new first child is visible
- the insertion keys ignore the character layer (synthetic non-English key event, physical code)
- Escape removes an empty childless block and one undo restores it
- Escape keeps an emptied block that still has children
- Ctrl+Tab nests the block under its previous sibling and keeps the surface
- Ctrl+Shift+Tab raises the block after its former parent

Green standing pins inside the suite (must survive the implementation unchanged):

- Escape with the shown menu closes only the menu (the add-editor-menu pin composes with the new
  Esc semantics on an empty block — the menu wins, nothing is deleted)
- Escape leaves a non-empty block intact (structure equality pin)
- Ctrl+Tab without a previous sibling changes nothing (boundary no-op)
- Ctrl+Shift+Tab on a top-level block changes nothing (boundary no-op)

## Production edits (tasks §3–§4)

- packages/domain/src/editor-protocol.ts — `block.insert` gains the optional
  `anchor { block, placement: 'before'|'after'|'first-child' }`; payloads without it validate
  unchanged (strictObject stays).
- packages/graph-worker/src/editor-runtime.ts — the anchor translates to outliner positions
  (`after`/`before` → `{kind, block}`; `first-child` → `{kind:'first-child', parent: anchor.block}`);
  the declared `parent` must agree with the anchor block (for before/after — with its actual parent,
  resolved via a snapshot read), otherwise the command is refused before any mutation.
- apps/web/src/main.tsx — App handlers `insertNeighbor` / `restack` / `escapeEmptyPass` routed
  through the existing `command()` pipeline (which expands collapsed ancestors of `reply.focus` and
  reapplies focus); `settleBlock` gained an optional explicit document so the Escape path settles a
  freshly inserted empty block that never entered `pending`/`committed`; RichBlock's wrap keydown
  (`onPassKeys`) recognizes Ctrl+Shift+ArrowDown/ArrowUp, Ctrl+Tab/Ctrl+Shift+Tab and Escape by
  physical key code with preventDefault only on the captured combinations, keeping the Escape
  priority ladder: open menu → menu only; empty content → release focus + settle away;
  non-empty → nothing structural.

Verification after implementation: `pnpm typecheck` exit 0; `pnpm exec vitest run
tests/unit/editor-runtime.test.ts tests/unit/editor-worker.test.ts` — 20 passed / 0 failed;
focused green e2e run — see the verification section appended after the run completes.

## Verification (tasks §5, 2026-10-11)

### Focused e2e suite — first green run and the read-race fix

Command: `pnpm exec playwright test tests/e2e/block-structure-keys.spec.ts --reporter=line`

First fully-implemented run measured **6 failed / 7 passed** — and every failure was a TEST-side
read race, not a production defect. The app's commands travel through its async task queue: an
immediate `expect(contenteditable).toBeVisible()` passed against the PREVIOUS pass's still-mounted
editor, and single-shot `rows()` snapshots read the DOM before the command reply landed (the error
contexts showed the insertion HAD happened — three rows with the active middle editor — only later
than the assertion). Tests 1–5, 10 and 11 were converted to poll structural state via
`expect.poll(() => rows(page))` (length / depth transitions), matching the already-green Esc tests'
pattern. Production code was untouched by this fix.

Second run after the fix:

```
13 passed (27.3s)
```

All 13 scenarios green, including the four standing pins.

### Standing adjacent e2e suites

Command: `pnpm exec playwright test tests/e2e/editor.spec.ts tests/e2e/editor-menu.spec.ts
tests/e2e/working-editor.spec.ts --reporter=line`

```
27 passed / 1 skipped (59.0s)
```

Exit 0. The single skip is the pre-existing backlink-panel pin (established carried state from the
earlier phases); none of the structural-key production edits disturbed the editor-menu, editor or
working-editor contracts.

### Repository verification

Command: `pnpm verify` (check:boundaries → check:specs → check:phase-gate audit → typecheck → full
vitest), foreground, 382s:

```
Architecture boundaries: OK
Specs: OK (21 capabilities)
GATE_STATUS: PASS (audit; MODEL_RECOMMENDATION implementation/test=DeepSeek-V4-Flash-0731-262k,
review=Qwen3.8-Flash-Next-262k; no scope drift, no MODEL_SWITCH_REQUIRED)
tsc -p tsconfig.json --noEmit: exit 0
Test Files  1 failed | 107 passed (108)
     Tests  1 failed | 420 passed (421)
```

The single failing test is the established carried red `UPSTREAM_PARSER_ORACLE_MISSING`
(tests/parity/parser-references.test.ts — the Phase 03 environment blocker, red before and after
this carrier; the chain stops there, so `pnpm verify` exits 1 on exactly it). Every component
attributable to this change is green, including phase-quality-gate.test.ts 16/16 standalone in this
run (the occasionally reproduced parallel-load timeout did not occur here). This matches the carried
state documented by the archived add-editor-menu POST report.

### Full e2e chain

Command: `pnpm exec playwright test --reporter=line` (fresh Vite server + fresh SQLite graph per
global-setup), background, 6.9m:

```
1 skipped
131 passed (6.9m)
```

Exit 0. The single skip remains the pre-existing backlink-panel pin; all 132 collected tests of the
whole repository chain are green or intentionally skipped, the new structural-key suite included.

## POST review (2026-10-11)

A single fresh read-only reviewer ran over these final bytes at PHASE_STATUS=VERIFICATION:
VERDICT PASS, mustFix none, four non-blocking advisories — resolved at booking:

1. tasks.md §2.2 and the control-record scope preamble named both unit suites, but all three new
   contracts live only in tests/unit/editor-runtime.test.ts; tests/unit/editor-worker.test.ts is
   unchanged and contributes its standing pin to the green 20 = 19 + 1. §2.2's wording was narrowed
   accordingly; the control record's IMPLEMENTATION_SCOPE entry stays as a scope allowance.
2. The «settle of an empty document on a block that has children keeps the block» item has no new
   unit contract of its own — it is covered by the pre-existing runtime test («empties a block that
   has children…») plus the new red-first e2e scenario «Escape keeps an emptied block that still
   has children». tasks.md §2.2 now attributes this honestly.
3. The refusal for a NONEXISTENT anchor block (competitive deletion) holds because the outliner
   snapshot read throws before insertBlock mutates, but only the parent-disagreement case carries a
   dedicated test. Disclosed rather than patched with a post-review speculative test; the pinned
   disagreement contract remains the protocol-boundary evidence.
4. apps/web/src/main.tsx Escape handling falls back to `initial` when `editorRef.current === null`
   — practically unreachable while the pass owns focus (the TipTap surface is mounted). Disclosed
   for completeness; judged outside the switch contract's letter.

## Iteration 2 run — outside-click pass exit (2026-10-11)

Operator directive: «При активном фокусе на блоке клик вне пределов блока (в пределах приложения)
должен снимать фокус с блока и переводить его в режим чтения.» Booked before any production edit:
delta-spec requirement with three scenarios, design D5, proposal bullet, tasks §7, control-record
flip VERIFICATION→IMPLEMENTATION with the tests/e2e/editor-menu.spec.ts scope amendment (strict
validate recomputed 24/0 after booking).

### Red-first e2e pins — tests/e2e/editor-menu.spec.ts

Command: `pnpm exec playwright test tests/e2e/editor-menu.spec.ts --reporter=line`

```
3 failed / 17 passed (1.5m)
```

Red exactly on the new mechanism, each at its directive assertion on both attempts: the pass
survives a click on empty page space (contenteditable stays mounted), the shown menu survives it,
and the uncommitted draft is lost to the void (read text projects empty). All 17 standing pins of
the suite stayed green — the defect is precisely the targetless-focusout blind spot described in
design D5.

### Production edit and green run

`apps/web/src/main.tsx` gained one App-level effect: a capture-phase `pointerdown` listener that,
while an editing pass is open, ends the pass through the ordinary commit-loss path
(`endEditing()` + `endFocus()`, the M8 semantics) whenever the primary button lands outside the
edited block's `.rich-block-wrap`. The decision reads only the refs (`editing.current`) and the
DOM (active surface lookup), so the first-render closure stays correct for the app's lifetime —
the same []-deps pattern as the route-settle effect above it. Menu row/buttons sit inside the
wrap and never trigger it; a window deactivation involves no pointerdown, so the held-focus
contract and every §8/§9 pin remain untouched. Targetless focusout after our own exit no longer
finds a live pass — the limbo class is gone at its cause.

`pnpm typecheck` exit 0. Green run:

```
20 passed (42.2s)
```

All three new pins green; all 17 standing pins unchanged.

### Regression and full verification (tasks §7.4)

Standing suites: `pnpm exec playwright test tests/e2e/editor.spec.ts
tests/e2e/working-editor.spec.ts --reporter=line` → 10 passed / 1 skipped (26.2s), exit 0 (the
editor-menu suite's own 20/20 above is its trio contribution); the skip is the pre-existing
backlink-panel pin.

`pnpm verify` (382s): boundaries OK, specs OK (21 capabilities), audit GATE_STATUS: PASS, typecheck
exit 0, full vitest 420 passed / 1 failed — again exactly the carried Phase 03 environment blocker
UPSTREAM_PARSER_ORACLE_MISSING, with phase-quality-gate.test.ts 16/16 standalone in this run.
Nothing attributable to the iteration is red.

Full fresh-server e2e chain: `pnpm exec playwright test --reporter=line` (background, 7.0m):

```
1 skipped
134 passed (7.0m)
```

Exit 0; the skip is the pre-existing backlink-panel pin. Three more collected tests than the
iteration-1 chain (131) — exactly the three new outside-click pins, all green among the standing
contracts.

`pnpm build:web` exit 0 (186 modules; new JS hash index-DdtkzTRY.js — the pointerdown pass-exit
effect entered the bundle; the CSS hash index-uATsSsVh.css is unchanged, this carrier touches no
style; chunk-size warning pre-existing).

### POST review of iteration 2 (2026-10-11)

A single fresh read-only reviewer ran over the final byte state at PHASE_STATUS=VERIFICATION:
VERDICT PASS, mustFix none, four non-blocking advisories — all carrying their resolutions:

1. The active surface is looked up via `document.querySelector('.rich-block[contenteditable="true"]')`
   rather than by the uuid from `editing.current` (main.tsx:517) — safe while at most one editing
   pass can be mounted (guaranteed by the focus state); recorded as a future-facing observation.
2. A null `.rich-block-wrap` ancestor would end the pass on any primary click including inside the
   surface (main.tsx:518–519) — unreachable in the current render (the wrap always exists,
   main.tsx:1092); defensive looseness, not a defect.
3. Non-primary buttons (middle/right) outside the block keep the pass — the delta is deliberately
   scoped to «primary pointer button» (specs/editor-ui/spec.md:103–104); remembered for the
   operator's hands-on check with a right click.
4. The gate reports still carried the iteration-1 bytes when the reviewer ran — re-booking over
   the final bytes through node .tmp/book-gate-hashes.mjs follows the verdict (expected state, no
   finding).

## Iteration 3 run — pass-switch geometry at any nesting depth (2026-10-11)

Operator defect report: from a parent pass with the shown menu, clicking the bottom-most child
collapses the parent's read surface under its first line — the child rows cover the remaining
content. Booked before any production edit: delta-spec requirement «Pass switches keep block
geometry at any nesting depth» with four scenarios, design D6, proposal bullet, tasks §8,
control-record third-iteration flip (strict validate recomputed valid; audit GATE_STATUS: PASS at
PHASE_STATUS=IMPLEMENTATION).

### Forensics before any production edit

A temporary diagnostic probe (tests/e2e/_probe-overlap.spec.ts, deleted after diagnosis — never
committed) reproduced the operator's exact gesture and measured geometry:

- Baseline (read mode): parent row height 94px (three lines), no inline styles.
- Menu open: wrap grows by the panel row (+33px incl. margin/inset), all rows consistent.
- After clicking the bottom child: parent row height collapses to 36px (min-height floor) while
  its read surface holds `style="height: 28px"` INLINE (baseline had none) with scrollHeight 89 >
  clientHeight 36 — the content paints out of the row box and the child rows cover lines 2–3.
- Control switch without the menu: inline stays null, height 94px — the leak is menu-bound.

Root cause (D6): the M4 effect writes the panel height imperatively on the toolbar DOM node
(`menu.style.height`, the only inline-height writer in apps/web/src). The wrap's slot-0 children
are positionally reconciled divs — the toolbar (edit branch, menu shown) and
`.rich-block.rich-readonly` (read branch) share the element type, so React reuses the toolbar node
as the read surface: className/children swap, but the imperative style that neither branch's JSX
declares survives. Only the «open menu → read» transition leaks (a menu closed before the pass
ends unmounts conditionally; short blocks hide the clip behind min-height).

### Red-first e2e pins — tests/e2e/editor-menu.spec.ts

Command: `pnpm exec playwright test tests/e2e/editor-menu.spec.ts --reporter=line`

First measurement: 3 failed / 21 passed — but two of the three failures were TEST-side setup
races: the nesting-completion poll awaited the ROW LENGTH (unchanged by Ctrl+Tab), letting the
next key press land on the surface being rebuilt by the command reply. Fixed in test bytes only —
the completion signal is the row's DEPTH (production untouched; same expect.poll discipline as
iteration 1).

Second measurement (the recorded red baseline):

```
3 failed / 21 passed (1.4m)
```

Each new pin red exactly at its directive assertion, retries included:

- entering a child from a parent pass with the shown menu — «родитель в чтении держит высоту всех
  своих строк»: |36 − 94| = 58 > 2;
- outside-click exit with the shown menu — «высота ряда после выхода равна высоте до входа»:
  |36 − 122| = 86 > 2;
- cross-branch switch with the menu on an ancestor — «ряд#1: контент не обрезан коробкой ряда»:
  scrollHeight 89 > clientHeight 37.

All 20 standing pins green; the fourth new pin (editor-element identity across the menu toggle)
measured GREEN pre-fix — a standing guard for TESSERA-CARET-JUMPS against over-eager keying, not
a red mechanism (its scenario cannot fail while the editor keeps its uuid-keyed element).

### Production edit and green run

`apps/web/src/main.tsx` gained explicit distinct keys on the wrap's slot children (D6):
`key="menu"` on the toolbar, `key="read"`/`key="expand"` on the read-branch nodes; the editor keeps
its standing `uuid:open|epoch` key, so within-pass reconciliation (including the menu toggle) is
untouched. The read surface now always mounts fresh — no imperative style can survive a branch
switch. No CSS change; scope unchanged.

`pnpm typecheck` exit 0. Green run:

```
24 passed (51.8s)
```

All three geometry pins green together with the identity guard and all 20 standing pins.

### Regression and full verification (tasks §8.4)

Standing suites, one run across the four contracts (`tests/e2e/editor.spec.ts
tests/e2e/editor-menu.spec.ts tests/e2e/working-editor.spec.ts
tests/e2e/block-structure-keys.spec.ts`):

```
1 skipped
47 passed (1.9m)
```

Exit 0. The skip is the pre-existing backlink-panel pin; all structural-key pins, all editor-menu
contracts (20 standing + 4 new) and the working-editor flows are green over the fixed bytes.

`pnpm verify` (393s): boundaries OK, specs OK (21 capabilities), audit GATE_STATUS: PASS (no scope
drift, no MODEL_SWITCH_REQUIRED), typecheck exit 0, full vitest 420 passed / 1 failed — exactly
the carried Phase 03 environment blocker UPSTREAM_PARSER_ORACLE_MISSING (the chain stops there;
exit 1 on exactly it), with phase-quality-gate.test.ts 16/16 standalone in this run. Nothing
attributable to the iteration is red.

`pnpm build:web` exit 0 (186 modules; new JS hash index-D6KtNuCJ.js — the slot keys entered the
bundle; the CSS hash index-uATsSsVh.css is unchanged, this iteration touches no style;
chunk-size warning pre-existing).

Full fresh-server e2e chain: `pnpm exec playwright test --reporter=line` (background, fresh Vite
server + fresh SQLite graph per global-setup):

```
1 skipped
138 passed (7.3m)
```

Exit 0; the skip is the pre-existing backlink-panel pin. Four more collected tests than the
iteration-2 chain (134+1) — exactly the four new geometry/identity pins, all green among the
standing contracts.

### POST review of iteration 3 (2026-10-11)

A single fresh read-only reviewer ran over the final byte state at PHASE_STATUS=VERIFICATION:
VERDICT PASS, mustFix none, four non-blocking advisories — all carrying their resolutions at
booking:

1. The clientHeight figure differs between the forensics probe (36) and the recorded red-baseline
   test measurement (37) — two honest measurements in different contexts (temporary probe vs suite
   run), no contradiction; kept as recorded, each dated to its own source.
2. The fourth new pin (editor-element identity across the menu toggle) measured GREEN pre-fix by
   nature — a standing guard for TESSERA-CARET-JUMPS, not a red-first mechanism; the run-doc and
   tasks §8.2 disclose this explicitly, and the marking pattern is retained.
3. openspec INFO lines about long requirement texts are pre-existing noise, exit 0 unaffected.
4. The ~393s verify and 7.3m full-chain runs are accepted as historical records per the
   add-editor-menu POST precedent, compensated by the reviewer's independent recomputation of the
   strict validation, machine audit, typecheck AND a direct focused suite rerun (24 passed /
   0 failed, 49.5s) over the current bytes.

Reviewer's independent recomputations: git status/diff scope (exactly the eight modified paths,
probe absent, no forbidden path touched incl. style.css/baseline/COMPATIBILITY-MATRIX/packages),
main.tsx diff reduced to the three slot keys + the D6 comment with the editor key byte-untouched,
editor-menu.spec.ts diff +159/−0 with all 20 standing tests intact, exactly four #### scenarios in
the new requirement, strict validate 24/0, audit GATE_STATUS: PASS without scope-drift or
MODEL_SWITCH_REQUIRED, typecheck 0, numeric cross-check across run-doc ↔ tasks §8 ↔ control record.
Parity: PASS as «no parity claim produced, L5 rows unchanged». Reviewer attestation: honest tier-2
floor, no higher class claimed.
